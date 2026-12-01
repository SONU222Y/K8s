IMAGE ?= telecom-knowledge-portal:latest
PORT  ?= 8000

.PHONY: build test serve image run deploy undeploy

build:            ## run the pipeline + validation gate -> site/data/
	python3 pipeline/build.py

test:             ## unit tests for the pipeline and gate
	python3 -m unittest discover -s pipeline/tests -v

serve: build      ## build, then serve the portal at http://localhost:$(PORT)
	cd site && python3 -m http.server $(PORT)

image:            ## container image (runs tests + gate inside the build)
	docker build -t $(IMAGE) .

run: image        ## run the image at http://localhost:8080
	docker run --rm -p 8080:8080 $(IMAGE)

deploy:           ## apply the Kubernetes manifests
	kubectl apply -k k8s/

undeploy:
	kubectl delete -k k8s/
