FROM dhi.io/nginx:latest

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/redirects.conf /etc/nginx/redirects.conf
COPY dist/ /usr/share/nginx/html/

EXPOSE 8080
