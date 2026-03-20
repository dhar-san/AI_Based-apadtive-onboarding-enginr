import os
from typing import List

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from skill_extractor import SkillExtractor
from skill_ontology import SkillOntology
from roadmap import generate_roadmap

load_dotenv()

ONTOLOGY_PATH = os.path.join(os.path.dirname(__file__), "data", "ontology.json")
RESOURCES_PATH = os.path.join(os.path.dirname(__file__), "data", "resources.json")

ontology = SkillOntology.load(ONTOLOGY_PATH, RESOURCES_PATH)
extractor = SkillExtractor(
    ontology=ontology,
    similarity_threshold=float(os.environ.get("SIMILARITY_THRESHOLD", "0.55")),
)

app = FastAPI(title="AI Adaptive Onboarding Engine - AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ExtractSkillsRequest(BaseModel):
    text: str
    textType: str  # resume | jd


class ExtractSkillsResponse(BaseModel):
    skills: List[str]


class GenerateRoadmapRequest(BaseModel):
    resumeSkills: List[str]
    jdSkills: List[str]


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/extract-skills", response_model=ExtractSkillsResponse)
def extract_skills(req: ExtractSkillsRequest):
    try:
        skills = extractor.extract_skills(text=req.text or "", text_type=req.textType or "resume")
        return {"skills": skills}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Skill extraction failed: {e}")


@app.post("/generate-roadmap")
def generate(req: GenerateRoadmapRequest):
    try:
        return generate_roadmap(
            resume_skills=req.resumeSkills or [],
            jd_skills=req.jdSkills or [],
            ontology=ontology,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Roadmap generation failed: {e}")


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)

