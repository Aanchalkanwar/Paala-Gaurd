import pytest

from app.nodes.advisory import make_advisory
from app.nodes.frost_assessment import assess


@pytest.mark.parametrize("minimum,decision,risk", [(-1, "WARN", "HIGH"), (1, "WARN", "MEDIUM"), (1.1, "NO_WARN", "LOW")])
def test_boundaries(minimum, decision, risk):
    result = assess("Wheat", "Flowering", minimum, 2.0)
    assert (result["decision"], result["risk"]) == (decision, risk)


@pytest.mark.parametrize("crop,stage,minimum", [("Chickpea", "Flowering", 5), ("Wheat", "Tillering", 5), ("Wheat", "Flowering", None)])
def test_review_when_evidence_missing(crop, stage, minimum):
    assert assess(crop, stage, minimum, 2.0)["decision"] == "REVIEW"


def test_gemini_output_with_invented_numbers_is_rejected():
    class Bad:
        def rephrase(self, prompt):
            return "Spray 500 ml now"

    state = {"request": {"crop": "Wheat", "growth_stage": "Flowering"}, "assessment": {"decision": "WARN"}}
    assert make_advisory(Bad())(state)["advisory"]["source"] == "template"
