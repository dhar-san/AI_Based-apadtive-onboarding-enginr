import json
import os
import re
from dataclasses import dataclass
from typing import Dict, List, Pattern, Tuple


def _alias_to_regex(alias: str) -> Pattern:
    # Convert aliases like "JSON Web Token" to a tolerant regex.
    parts = [p for p in alias.strip().split() if p]
    escaped = [re.escape(p) for p in parts]
    # Boundaries prevent matching inside bigger words.
    if not escaped:
        return re.compile(r"a^")  # never matches
    inner = r"\s+".join(escaped)
    pattern = rf"(?<!\w){inner}(?!\w)"
    return re.compile(pattern, flags=re.IGNORECASE)


@dataclass
class SkillOntology:
    ontology: Dict[str, Dict]
    resources: Dict[str, List[str]]

    @staticmethod
    def load(ontology_path: str, resources_path: str) -> "SkillOntology":
        with open(ontology_path, "r", encoding="utf-8") as f:
            ontology = json.load(f)
        with open(resources_path, "r", encoding="utf-8") as f:
            resources = json.load(f)
        return SkillOntology(ontology=ontology, resources=resources)

    @property
    def prerequisites_map(self) -> Dict[str, List[str]]:
        return {skill: data.get("prerequisites", []) for skill, data in self.ontology.items()}

    @property
    def skills(self) -> List[str]:
        return list(self.ontology.keys())

    def alias_patterns(self) -> List[Tuple[str, Pattern]]:
        patterns: List[Tuple[str, Pattern]] = []
        for skill, data in self.ontology.items():
            for alias in data.get("aliases", []) or []:
                alias = str(alias).strip()
                if not alias:
                    continue
                patterns.append((skill, _alias_to_regex(alias)))
        return patterns

    def ensure_resources(self, skill: str) -> List[str]:
        # Always return something for UI completeness.
        return self.resources.get(skill) or [f"Search official docs and tutorials for {skill}."]

    def dependency_edges(self) -> List[Tuple[str, str]]:
        # Edge direction: prerequisite -> dependent
        edges: List[Tuple[str, str]] = []
        for dependent, prereqs in self.prerequisites_map.items():
            for prereq in prereqs:
                edges.append((prereq, dependent))
        return edges

