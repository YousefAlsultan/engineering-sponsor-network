# sponsierra.com browser connection incident

Status: unresolved. Reported by the founder on 2027-01-01 UTC.

The founder's browser shows “Hmmm… can't reach this page” for `https://sponsierra.com/`, while the same device opens `https://sponsierra-app.sponsierra-platform.workers.dev/`. The Cloudflare zone is active, both `sponsierra.com` and `www.sponsierra.com` are enabled custom domains on `sponsierra-app`, and direct HTTP/1.1 and Node HTTP/2 requests to the custom domain return HTTP 200. Automated Edge 159 repeatedly fails before receiving page headers with `ERR_HTTP2_PROTOCOL_ERROR`. Its network log shows Cloudflare sending HTTP/2 `GOAWAY` with error code `9 (COMPRESSION_ERROR)` and `last_accepted_stream_id: 0`. The failure occurs for the home page, static files, and API paths. Disabling HTTP/2 in the test browser lets the page load. The Cloudflare zone API reports HTTP/2 as on and not editable; attempting to turn it off returned error 1015.

The Worker and published data remain available through the temporary `workers.dev` address. Refreshing the existing custom-domain attachment gave only a transient successful request. A temporary apex-to-www redirect did not fix the protocol failure and was removed. HTTP/3 was restored to its original on setting. No DNS, nameserver, account, or site code changes were kept from these experiments.

Next diagnostic step: test on another device/network and raise the HTTP/2 `GOAWAY COMPRESSION_ERROR` evidence with Cloudflare support or its community forum if the issue persists. The browser connection fails before the Worker receives the request, so application error logs cannot establish the cause. The temporary `workers.dev` address is the working access path meanwhile.
