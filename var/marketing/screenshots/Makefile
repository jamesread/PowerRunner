# Regenerates marketing screenshots of the game. Run `make` here (or
# `make screenshots` from the repo root); the local server is always stopped
# afterwards.
#
# PowerRunner is a client-only game, so the throwaway "stack" is just
# `vite preview` of a fresh build on a non-default port, and the "seed" is the
# fictional save in seed/progression.json applied by scripts/stage.py.

ROOT := $(abspath ../../..)
HERE := $(abspath .)
TMP := $(HERE)/tmp

PREVIEW_PORT := 18490
PREVIEW_URL := http://127.0.0.1:$(PREVIEW_PORT)/

.PHONY: all build up shoot manifest down clean

all:
	@$(MAKE) build up shoot manifest; rc=$$?; $(MAKE) down; exit $$rc

build:
	[ -d $(ROOT)/node_modules ] || (cd $(ROOT) && npm ci)
	cd $(ROOT) && npm run build

up:
	mkdir -p $(TMP)
	cd $(ROOT) && { npx vite preview --host 127.0.0.1 --port $(PREVIEW_PORT) --strictPort > $(TMP)/preview.log 2>&1 & echo $$! > $(TMP)/preview.pid; }
	@for i in $$(seq 30); do curl -fsS $(PREVIEW_URL) >/dev/null 2>&1 && exit 0; sleep 1; done; \
		echo "Preview server did not start; see $(TMP)/preview.log"; exit 1

shoot:
	repo-helper screenshot --config screenshots.ini

manifest:
	./generate-manifest.py

down:
	-@if [ -f $(TMP)/preview.pid ]; then \
		pkill -P $$(cat $(TMP)/preview.pid) 2>/dev/null; \
		kill $$(cat $(TMP)/preview.pid) 2>/dev/null; \
		rm -f $(TMP)/preview.pid; fi; true

clean: down
	rm -rf $(TMP)
