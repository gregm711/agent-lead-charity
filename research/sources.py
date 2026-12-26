"""Read public text from the preselected research sources. Never follow model links."""

from html.parser import HTMLParser
from urllib.request import Request, HTTPRedirectHandler, build_opener
from urllib.parse import urlparse
import re


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hidden = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript", "svg"):
            self.hidden += 1

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript", "svg"):
            self.hidden = max(0, self.hidden - 1)

    def handle_data(self, value):
        if not self.hidden:
            self.parts.append(value)


def fetch(sources):
    docs = {}
    for key, (_, url) in sources.items():
        origin = urlparse(url)
        if origin.scheme != "https" or origin.netloc not in {
            "www.givewell.org",
            "allchicago.org",
        }:
            raise ValueError("Source outside allowlist")
        with build_opener(NoRedirects()).open(
            Request(url, headers={"User-Agent": "AutonomousPhilanthropyResearch/0.1"}),
            timeout=20,
        ) as response:
            if urlparse(response.url).netloc != origin.netloc:
                raise ValueError("Unexpected source redirect")
            reader = Text()
            reader.feed(response.read(3000000).decode("utf8", "replace"))
        cleaned = " ".join(" ".join(reader.parts).split())
        if len(cleaned) < 1000:
            raise ValueError("No usable text for " + key)
        fragments = re.split(r"(?<=[.?!]) ", cleaned)
        docs[key] = " ".join(
            s
            for s in fragments
            if re.search(
                r"funding|grant|cost|uncertaint|assistance|eviction|coverage|donor",
                s,
                re.I,
            )
        )[:5000]
        if not docs[key]:
            raise ValueError("No evidence for " + key)
    return docs
