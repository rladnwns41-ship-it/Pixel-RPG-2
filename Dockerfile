FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go obsizes.json ./
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o /app .

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /srv
COPY --from=build /app /srv/app
COPY public /srv/public
ENV PUBLIC_DIR=/srv/public
CMD ["/srv/app"]
