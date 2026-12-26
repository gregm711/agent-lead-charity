"""Let independent agents identify high-potential programs outside the initial directory."""

from .field import GOAL, PROGRAMS, run

QUESTIONS = {
    "prevention": "preventing deaths through a neglected global health intervention",
    "pollution": "reducing toxic exposure or air pollution in lower-income countries",
    "nutrition": "tackling micronutrient deficiencies or malnutrition at scale",
    "learning": "improving basic literacy or numeracy in low-resource schools",
    "evictions": "US homelessness prevention or housing access with evidence on stable housing",
    "incomeplus": "sustained income gains or poverty reduction for very poor households",
    "animalcare": "reducing suffering of farmed animals",
    "newborn": "preventing maternal or neonatal mortality",
}

DISCOVER = (
    """Choose a real, relatively overlooked nonprofit with an unusually strong impact case for the assigned aim.
Search for alternatives and take your strongest pick. Avoid household names and the following already covered groups: """
    + ", ".join(x[0] for x in PROGRAMS.values())
    + """, Ansh, New Incentives, Against Malaria Foundation, Evidence Action, Helen Keller, Malaria Consortium, GiveWell, All Chicago, GiveDirectly and Y-Foundation.
Explain why donors might miss the group, why you singled it out relative to a named alternative and what could overturn the pick.
Include additional fields name (organization), program (short intervention name) and overlooked (your specific thesis and comparison with [n] sources, not a measured popularity claim).
"""
    + GOAL.replace("exactly these keys", "these keys as well")
)

if __name__ == "__main__":
    run(
        {
            k: ("Identify an overlooked organization", v, "")
            for k, v in QUESTIONS.items()
        },
        DISCOVER,
        "discovery",
        2,
    )
