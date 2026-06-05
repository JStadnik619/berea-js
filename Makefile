PHONY: build, run

# Docker/Nginx is only used for SPA fallback in local dev

# Mount source code to enable hot-reload
run:
	docker run --rm -p 8080:80 \
		-v "$(PWD):/usr/share/nginx/html" \
		-v "$(PWD)/nginx.conf:/etc/nginx/conf.d/default.conf" \
		nginx:alpine

clean:
	echo "delete thing"