from __future__ import annotations

from collections import defaultdict, deque
import heapq
from typing import Deque, Dict, List, Set, Tuple

from skill_ontology import SkillOntology


def _intersection_ordered(a: List[str], b_set: Set[str]) -> List[str]:
    return [x for x in a if x in b_set]


def _difference_ordered(a: List[str], b_set: Set[str]) -> List[str]:
    return [x for x in a if x not in b_set]


def _toposort(nodes: Set[str], edges: List[Tuple[str, str]]) -> List[str]:
    # Edge direction: prereq -> dependent
    adj: Dict[str, List[str]] = defaultdict(list)
    indegree: Dict[str, int] = {n: 0 for n in nodes}

    for u, v in edges:
        if u not in nodes or v not in nodes:
            continue
        adj[u].append(v)
        indegree[v] += 1

    # Use a min-heap so ordering is deterministic across runs.
    q: List[str] = [n for n in nodes if indegree.get(n, 0) == 0]
    heapq.heapify(q)
    out: List[str] = []

    while q:
        n = heapq.heappop(q)
        out.append(n)
        for m in adj.get(n, []):
            indegree[m] -= 1
            if indegree[m] == 0:
                heapq.heappush(q, m)

    # Cycle fallback (shouldn't happen with sane prerequisites).
    if len(out) != len(nodes):
        return sorted(nodes)
    return out


def _compute_distances(
    topo: List[str], prerequisites_map: Dict[str, List[str]], subgraph_nodes: Set[str]
) -> Dict[str, int]:
    dist: Dict[str, int] = {n: 0 for n in topo}
    for n in topo:
        prereqs = [p for p in prerequisites_map.get(n, []) if p in subgraph_nodes]
        if not prereqs:
            dist[n] = 0
            continue
        dist[n] = max(dist.get(p, 0) + 1 for p in prereqs) if prereqs else 0
    return dist


def _level_from_distance(distance: int) -> str:
    if distance <= 0:
        return "Beginner"
    if distance <= 2:
        return "Intermediate"
    return "Advanced"


def _ancestors_for_skill(skill: str, prerequisites_map: Dict[str, List[str]]) -> Set[str]:
    # Return all transitive prerequisites for `skill`.
    seen: Set[str] = set()
    stack: List[str] = list(prerequisites_map.get(skill, []) or [])
    while stack:
        cur = stack.pop()
        if cur in seen:
            continue
        seen.add(cur)
        stack.extend(prerequisites_map.get(cur, []) or [])
    return seen


def generate_roadmap(
    resume_skills: List[str],
    jd_skills: List[str],
    ontology: SkillOntology,
) -> Dict:
    resume_set = set(resume_skills)
    jd_set = set(jd_skills)

    matched_skills = _intersection_ordered(jd_skills, resume_set)
    missing_skills = _difference_ordered(jd_skills, resume_set)

    if jd_skills:
        match_percentage = round((len(matched_skills) / len(jd_skills)) * 100, 1)
    else:
        match_percentage = 0.0

    prerequisites_map = ontology.prerequisites_map
    dependency_edges = ontology.dependency_edges()  # prereq -> dependent

    # We include missing skills and all prerequisites required to reach them.
    subgraph_nodes: Set[str] = set(missing_skills)
    for m in missing_skills:
        subgraph_nodes |= _ancestors_for_skill(m, prerequisites_map)

    # Keep edges within the subgraph.
    edges_in_subgraph = [
        (u, v) for (u, v) in dependency_edges if u in subgraph_nodes and v in subgraph_nodes
    ]

    topo = _toposort(subgraph_nodes, edges_in_subgraph)
    dist = _compute_distances(topo, prerequisites_map, subgraph_nodes)

    # Reasoning: for each roadmap skill, decide why it appears.
    missing_set = set(missing_skills)
    reasoning: List[Dict] = []
    roadmap: List[Dict] = []

    # Precompute which missing skills are unlocked by each prerequisite node.
    # If node is an ancestor of missing skill, it's needed.
    prerequisite_unlocks: Dict[str, Set[str]] = defaultdict(set)
    for m in missing_skills:
        ancestors = _ancestors_for_skill(m, prerequisites_map)
        for a in ancestors:
            prerequisite_unlocks[a].add(m)

    for idx, skill in enumerate(topo):
        prereqs = [p for p in prerequisites_map.get(skill, []) if p in subgraph_nodes]
        level = _level_from_distance(dist.get(skill, 0))
        resources = ontology.ensure_resources(skill)

        if skill in missing_set:
            why = f"{skill} is recommended because it is required in the job description and was not found in your resume."
        else:
            unlocks = sorted(prerequisite_unlocks.get(skill, set()))
            if unlocks:
                why = (
                    f"{skill} is recommended because it is a prerequisite for reaching: {', '.join(unlocks[:3])}."
                )
            else:
                why = f"{skill} is recommended as part of the dependency chain for your missing requirements."

        roadmap_item = {
            "level": level,
            "skill": skill,
            "order": idx,
            "prerequisites": prereqs,
            "resources": resources,
            "why": why,
        }
        roadmap.append(roadmap_item)

        reasoning.append(
            {
                "skill": skill,
                "why": why,
                "evidence": {
                    "inResume": skill in resume_set,
                    "inJD": skill in jd_set,
                    "isMissing": skill in missing_set,
                },
            }
        )

    return {
        "resumeSkills": resume_skills,
        "jdSkills": jd_skills,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "matchPercentage": match_percentage,
        "roadmap": roadmap,
        "reasoning": reasoning,
    }

