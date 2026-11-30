.DEFAULT_GOAL := help

BUN ?= bun
HELM ?= helm
PYTHON ?= python3
RELEASE ?= xsphere
NAMESPACE ?= sandbox
VALUES ?= deploy/values-dev.yaml
API_IMAGE ?= sandbox-api:xsphere-dev
ROUTER_IMAGE ?= sandbox-router:xsphere-dev
CONTROLLER_IMAGE ?= agent-sandbox-controller:xsphere-dev
CONTROLLER_TAG ?= v1.0.12
CONTROLLER_NAMESPACE ?= agent-sandbox-system
BASELINE ?= 55-20261004
SHA256SUM ?= shasum -a 256

.PHONY: help install lint typecheck test build check render image dev image-tools-check controller-build router-build controller-image router-image images controller-render
.PHONY: baseline-check baseline-local-check

help:
	@echo 'xsphere: install | check | build | render | image | dev'
	@echo 'gVisor: external dependency; see runtime/README.md'
	@echo 'Shared components: controller-build | router-build | images | controller-render'
	@echo 'check/render are offline and do not change node runtimes.'
	@echo 'Override VALUES with a local file for your environment.'
	@echo 'Frozen baseline: baseline-check | baseline-local-check (requires private local bundle)'

install:
	cd sandbox-api && $(BUN) install --frozen-lockfile

lint:
	cd sandbox-api && $(BUN) run lint
	KUBECONFIG=/dev/null $(HELM) lint deploy/chart --strict -f $(VALUES)

typecheck:
	cd sandbox-api && $(BUN) run typecheck

test:
	cd sandbox-api && NODE_ENV=production LOG_LEVEL=silent $(BUN) test

build:
	cd sandbox-api && $(BUN) run build

check: lint typecheck test build image-tools-check

render:
	@KUBECONFIG=/dev/null $(HELM) template $(RELEASE) deploy/chart --namespace $(NAMESPACE) -f $(VALUES)

image:
	docker build -t $(API_IMAGE) sandbox-api

dev:
	cd sandbox-api && $(BUN) run dev

image-tools-check:
	$(PYTHON) -m unittest discover -s ../dev/tools -p 'push_images_test.py' -v -b

controller-build:
	$(MAKE) -C .. build-controller

router-build:
	$(MAKE) -C .. build-sandbox-router

controller-image:
	docker build -t $(CONTROLLER_IMAGE) -f ../Dockerfile ..

router-image:
	docker build -t $(ROUTER_IMAGE) -f ../sandbox-router/Dockerfile ..

images: image controller-image router-image

controller-render:
	@KUBECONFIG=/dev/null $(HELM) template agent-sandbox ../helm --namespace $(CONTROLLER_NAMESPACE) --set namespace.create=false --set namespace.name=$(CONTROLLER_NAMESPACE) --set image.tag=$(CONTROLLER_TAG) --set controller.extensions=true

# Snapshot checks are explicit: later development may intentionally diverge from
# this baseline without rewriting its historical checksums to make it pass.
baseline-check:
	cd .. && $(SHA256SUM) -c xsphere/archive/baseline-$(BASELINE).sha256

baseline-local-check: baseline-check
	$(SHA256SUM) -c archive/baseline-$(BASELINE).local.sha256
	cd local/baseline-$(BASELINE) && $(SHA256SUM) -c SHA256SUMS
