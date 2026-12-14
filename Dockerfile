FROM dhi.io/nginx:1-alpine3.23

LABEL org.opencontainers.image.source="https://github.com/afonsodemori/afonsodev-web"
LABEL org.opencontainers.image.licenses=MIT

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/redirects.conf /etc/nginx/redirects.conf
COPY dist/ /usr/share/nginx/html/

EXPOSE 8080
