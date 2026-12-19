"""Export the canonical English exercise copy as a printable, offline review sheet."""
from hashlib import sha256
from html import escape
import json
from pathlib import Path

raw = Path("content/experiences.en.json").read_bytes()
data = json.loads(raw)
print("""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Unrush 1.0 · Exercise review</title>
<style>
body{margin:0 auto;padding:4vw;max-width:820px;color:#15373d;background:#fbfaf6;
font:17px/1.55 -apple-system,system-ui,sans-serif}h1,h2{font:normal 2.2em Georgia,serif}
h2{font-size:1.8em;margin-top:2em}h3{margin-bottom:0}small,code{overflow-wrap:anywhere}
li{padding:.6em 0;border-bottom:1px solid #b7cfc8;break-inside:avoid}
li::marker,small{color:#436663}summary{cursor:pointer}
header{background:#10313d;color:#fff4df;border-radius:20px;padding:2em}
@media print{header{color:#15373d;background:white;padding:0}section{break-before:page}
body{font-size:11pt}h2,h3{break-after:avoid}li{padding-bottom:1.1em}}
</style><header>UNRUSH &nbsp; / &nbsp; 1.0 &nbsp; / &nbsp; DRAFT
<h1>Exercise copy review</h1>
<p>For a qualified reviewer. Check for pressure to disclose, implied advice or guarantees,
distress, clarity, inclusivity and safe ways to stop. Record the section and item number
for each change. Review the exact revised copy again before sign-off.</p></header>""")
print("<p>", escape(data["contentVersion"]), " · ", escape(data["locale"]), "</p>")
print("<small>Source SHA-256 &nbsp;", sha256(raw).hexdigest(), "</small>")
print("<p>Reviewer ____________________ &nbsp; Date ____________</p>")
print("<p>Decision and scope ________________________________________</p>")


def group(title, entries, refs):
    print("<h2>", escape(title), "</h2><small>", escape(", ".join(refs)), "</small><ol>")
    for entry in entries:
        print("<li>", escape(entry), "</li>")
    print("</ol>")


group("Check-in", [data["globalSafety"]] + [f"{k} · {v}" for k, v in
      data["recommendationReasons"].items()], data["checkInEvidenceIds"])
for lens in data["perspectives"]:
    print("<section>")
    group(lens["title"], lens["questions"], lens["evidenceIds"])
    print("<p>Opening prompt ·", escape(lens["prompt"]), "</p></section>")
print("<section>")
waiting = data["waiting"]
group(waiting["title"], [waiting[k] for k in ["invitation", "guide", "prompt", "safety"]],
      waiting["evidenceIds"])
for scene in waiting["scenes"].values():
    group(scene["name"], [scene[k] for k in ["hint", "action", "end"]] + scene["questions"]
          + [f"{s} · {a}" for s, a in zip(scene["steps"], scene["actions"], strict=True)],
          waiting["evidenceIds"])
print("</section><section>")
for world in data["invitations"]:
    group(world["world"], [world[k] for k in ["title", "prompt", "gesture", "action", "question"]],
          world["evidenceIds"])
end = data["enough"]
group(end["title"], [end[k] for k in ["prompt", "closing", "safety"]], end["evidenceIds"])
print("</section></html>")
