import os
import re
from typing import Dict, List, Optional, Tuple

from skill_ontology import SkillOntology


_FALLBACK_STOPWORDS = {
    "and",
    "or",
    "the",
    "to",
    "with",
    "for",
    "of",
    "in",
    "on",
    "at",
    "an",
    "a",
    "from",
    "by",
    "using",
    "use",
    "experience",
    "knowledge",
    "skills",
    "skill",
    "required",
}


class SkillExtractor:
    def __init__(self, ontology: SkillOntology, similarity_threshold: float = 0.55):
        self.ontology = ontology
        self.similarity_threshold = similarity_threshold

        # Optional semantic model. If sentence-transformers (or its native deps)
        # cannot be imported on this machine, we keep working in fallback mode.
        self._model = None
        self._alias_texts: List[str] = []
        self._alias_skill_map: List[str] = []
        self._alias_embeddings = None
        self._semantic_disabled = False

    def _ensure_model_loaded(self) -> None:
        if self._semantic_disabled:
            return
        if self._alias_embeddings is not None:
            return

        try:
            from sentence_transformers import SentenceTransformer  # type: ignore
            import numpy as np  # type: ignore
        except Exception:
            # Fallback mode: keyword/alias matching only.
            self._model = None
            self._alias_embeddings = None
            self._semantic_disabled = True
            return

        try:
            model_name = os.environ.get("SENTENCE_TRANSFORMERS_MODEL", "all-MiniLM-L6-v2")
            self._model = SentenceTransformer(model_name)
        except Exception:
            self._model = None
            self._alias_embeddings = None
            self._semantic_disabled = True
            return

        # Embed each ontology alias phrase so we can map semantic candidates to ontology skills.
        alias_texts: List[str] = []
        alias_skill_map: List[str] = []

        for skill, data in self.ontology.ontology.items():
            alias_texts.append(skill)
            alias_skill_map.append(skill)

            for alias in data.get("aliases", []) or []:
                alias = str(alias).strip()
                if not alias:
                    continue
                alias_texts.append(alias)
                alias_skill_map.append(skill)

        self._alias_texts = alias_texts
        self._alias_skill_map = alias_skill_map

        # Import numpy lazily (see top-level note).
        import numpy as np  # type: ignore

        emb = self._model.encode(
            alias_texts, normalize_embeddings=True, show_progress_bar=False
        )
        self._alias_embeddings = np.asarray(emb, dtype=np.float32)

    def _extract_candidates(self, text: str) -> List[str]:
        # Basic tokenization + n-grams to capture multi-word skills.
        cleaned = text.replace("/", " ").replace("+", " + ")
        tokens = re.findall(r"[A-Za-z0-9][A-Za-z0-9#+.-]{0,}", cleaned)
        tokens = [t.strip() for t in tokens if t and len(t.strip()) >= 2]
        tokens_lower = [t.lower() for t in tokens]

        candidates: List[str] = []
        for i, tok in enumerate(tokens):
            tl = tokens_lower[i]
            if tl in _FALLBACK_STOPWORDS:
                continue
            candidates.append(tokens[i])
            # bi-grams + tri-grams
            for n in (2, 3):
                if i + n <= len(tokens):
                    ng_tokens = [tokens[j] for j in range(i, i + n)]
                    ng_lower = [tokens_lower[j] for j in range(i, i + n)]
                    if any(x in _FALLBACK_STOPWORDS for x in ng_lower):
                        continue
                    candidates.append(" ".join(ng_tokens))

        # De-duplicate while preserving order
        seen = set()
        out: List[str] = []
        for c in candidates:
            key = c.strip().lower()
            if key in seen:
                continue
            seen.add(key)
            out.append(c.strip())
        return out[:200]

    def _alias_keyword_matches(self, text: str) -> Dict[str, float]:
        matches: Dict[str, float] = {}
        for skill, pattern in self.ontology.alias_patterns():
            if pattern.search(text):
                matches[skill] = max(matches.get(skill, 0.0), 1.0)
        return matches

    def extract_skills(self, text: str, text_type: str = "resume") -> List[str]:
        text = text or ""
        if not text.strip():
            return []

        # 1) Deterministic alias matching (fast, no model required)
        skill_scores: Dict[str, float] = self._alias_keyword_matches(text)

        # 2) Embedding-based semantic mapping (optional; may be disabled by env/import restrictions)
        self._ensure_model_loaded()
        if self._model is not None and self._alias_embeddings is not None:
            try:
                candidates = self._extract_candidates(text)
                if candidates:
                    import numpy as np  # type: ignore

                    cand_emb = self._model.encode(
                        candidates,
                        normalize_embeddings=True,
                        show_progress_bar=False,
                    )
                    cand_emb = np.asarray(cand_emb, dtype=np.float32)

                    # cosine similarity since embeddings are normalized
                    sims = cand_emb @ self._alias_embeddings.T
                    best_idx = sims.argmax(axis=1)
                    best_sim = sims.max(axis=1)

                    for idx, sim in zip(best_idx, best_sim):
                        if float(sim) < float(self.similarity_threshold):
                            continue
                        skill = self._alias_skill_map[int(idx)]
                        # Keep best score across all candidates.
                        skill_scores[skill] = max(
                            skill_scores.get(skill, 0.0), float(sim)
                        )
            except Exception:
                # Fallback: return alias keyword matches only.
                pass

        # Return skills ordered by confidence.
        ordered = sorted(skill_scores.items(), key=lambda kv: kv[1], reverse=True)
        return [skill for skill, _score in ordered]

