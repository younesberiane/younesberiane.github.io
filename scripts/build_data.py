"""Fetch drakeo338's merged PRs in other people's repos, with star counts.

Writes data.json and refreshes the list baked into index.html, so the page
paints the full list at once and never calls the GitHub API from a browser.
Writes nothing when the search answer is empty or incomplete.
"""
import datetime, json, os, re, urllib.error, urllib.parse, urllib.request

Q = "is:pr is:merged author:drakeo338 -user:drakeo338 -user:younesberiane"
TOKEN = os.environ.get("GITHUB_TOKEN", "")


def get(url):
    req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json"})
    if TOKEN:
        req.add_header("Authorization", "Bearer " + TOKEN)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


merged, page = [], 1
while True:
    s = get("https://api.github.com/search/issues?per_page=100&page=%d&q=%s" % (page, urllib.parse.quote(Q)))
    # GitHub sets this when the search timed out and some PRs are missing.
    if s.get("incomplete_results"):
        raise SystemExit("build_data: the search answer is incomplete; nothing written")
    for i in s["items"]:
        at = (i.get("pull_request") or {}).get("merged_at")
        if at:
            merged.append({"repo": i["repository_url"].split("/repos/")[1], "n": i["number"], "at": at})
    if len(s["items"]) < 100 or page * 100 >= s["total_count"]:
        break
    page += 1
if not merged:
    raise SystemExit("build_data: the search found no merged PRs; nothing written")

# GitHub search sometimes stops returning a merged PR (on 7 Dec 2026 it dropped both
# debpalash/VoiceStudio PRs). Each PR listed by the profile repository (data/fixes.json) or by
# the last run is read directly when the search missed it, so the GitHub profile and this page
# count the same PRs. A PR that is gone (404, 410, 451), not merged or not his stays out.
FIXES = "https://raw.githubusercontent.com/drakeo338/drakeo338/main/data/fixes.json"
known = set()
try:
    with urllib.request.urlopen(FIXES, timeout=30) as r:
        known.update(json.load(r))
except Exception:
    pass  # the search answer alone is still a full answer
try:
    with open("data.json") as f:
        known.update("%s#%s" % (m["repo"], m["n"]) for m in json.load(f)["merged"])
except (OSError, ValueError, KeyError, TypeError):
    pass
seen = {("%s#%s" % (m["repo"], m["n"])).lower() for m in merged}
for key in sorted(known):
    if key.lower() in seen or "#" not in key:
        continue
    full, num = key.rsplit("#", 1)
    try:
        pr = get("https://api.github.com/repos/%s/pulls/%s" % (full, urllib.parse.quote(num)))
    except urllib.error.HTTPError as e:
        if e.code in (404, 410, 451):  # deleted, made private or blocked
            continue
        raise SystemExit("build_data: GitHub answered %d for %s; nothing written" % (e.code, key))
    repo = ((pr.get("base") or {}).get("repo") or {}).get("full_name", "")
    if not pr.get("merged_at") or (pr.get("user") or {}).get("login", "").lower() != "drakeo338":
        continue
    if not repo or repo.split("/")[0].lower() in ("drakeo338", "younesberiane"):
        continue
    k = ("%s#%s" % (repo, pr["number"])).lower()
    if k in seen:  # a renamed repository the search already returned under its new name
        continue
    seen.add(k)
    merged.append({"repo": repo, "n": pr["number"], "at": pr["merged_at"]})

# Star counts from the last run, kept for a repo whose lookup fails this time.
try:
    with open("data.json") as f:
        old_stars = json.load(f)["stars"]
except (OSError, ValueError, KeyError, TypeError):
    old_stars = {}

stars, kept = {}, []
for rp in sorted({m["repo"] for m in merged}):
    try:
        stars[rp] = get("https://api.github.com/repos/" + rp)["stargazers_count"]
    except Exception:
        if rp in old_stars:
            stars[rp] = old_stars[rp]
            kept.append(rp)

now = datetime.datetime.now(datetime.timezone.utc)
data = {"t": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "merged": merged, "stars": stars}
with open("data.json", "w") as f:
    json.dump(data, f, separators=(",", ":"))

rows = sorted(merged, key=lambda m: (-stars.get(m["repo"], 0), m["repo"].lower(), m["n"]))
baked = json.dumps([[m["repo"], m["n"], stars.get(m["repo"], 0), m["at"]] for m in rows], separators=(",", ":"))
html = open("index.html").read()
html = re.sub(r'var SNAP = "[^"]*";', 'var SNAP = "%s";' % now.strftime("%Y-%m-%d"), html, count=1)
html = re.sub(r"var list = \[\[.*?\]\]", lambda _: "var list = " + baked, html, count=1)
# The headline numbers in the HTML show before the script runs; keep them current.
projects = {m["repo"].lower(): stars.get(m["repo"], 0) for m in merged}
total = sum(projects.values())
# Same threshold as BIG in index.html (the "10k+ stars" tile):
# 9,950 is the lowest count fmt() shows as "10k".
big = sum(1 for s in projects.values() if s >= 9950)
# Same as fmt() in index.html.
if total >= 1e6:
    k = ("%.1f" % (round(total / 1e5) / 10)).removesuffix(".0") + "M"
elif total >= 1000:
    k = ("%.1f" % (round(total / 100) / 10)).removesuffix(".0") + "k"
else:
    k = str(total)
html = re.sub(r'(data-count="prs">)\d+', lambda m: m.group(1) + str(len(merged)), html)
html = re.sub(r'(data-count="projects">)\d+', lambda m: m.group(1) + str(len(projects)), html)
html = re.sub(r'(data-count="stars" data-fmt="k">)[^<]*', lambda m: m.group(1) + k, html)
html = re.sub(r'(data-count="big">)\d+', lambda m: m.group(1) + str(big), html)
open("index.html", "w").write(html)
print(len(merged), "merged PRs,", len(stars), "repos")
if kept:
    print("star lookup failed, last run's count kept for:", ", ".join(kept))
