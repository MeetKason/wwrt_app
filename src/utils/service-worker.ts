/* eslint-disable no-restricted-globals */
// Service worker: video / large media cache (aligned with shanxi-qixiang-web)
// @ts-nocheck

import { clientsClaim } from "workbox-core";
import { registerRoute } from "workbox-routing";
import { RangeRequestsPlugin } from "workbox-range-requests";

declare const self: ServiceWorkerGlobalScope;

self.addEventListener("fetch", (event: FetchEvent) => {
  self.skipWaiting();
  if (event.request.destination === "video") {
    console.log("SW: intercept video", event.request.url);
  }
  if (event.request.url.includes("mp4")) {
    console.log("SW: mp4 request", event.request.url);
  }
});

clientsClaim();

registerRoute(
  ({ request, url }: { request: Request; url: URL }) => {
    const isVideo =
      request.destination === "video" ||
      url.pathname.endsWith(".mp4") ||
      url.pathname.endsWith(".m4v");

    const isUploadImage =
      url.pathname.includes("/adminupload/images/") &&
      (url.pathname.endsWith(".png") ||
        url.pathname.endsWith(".jpg") ||
        url.pathname.endsWith(".webp"));

    return isVideo || isUploadImage;
  },
  async ({ event }: { event: FetchEvent }) => {
    const cache = await caches.open("video-cache-v1");
    const cachedResponse = await cache.match(event.request);

    if (cachedResponse) {
      const plugin = new RangeRequestsPlugin();
      return plugin.cachedResponseWillBeUsed({
        request: event.request,
        cachedResponse,
      });
    }

    const networkRequest = new Request(event.request, { headers: {} });
    const response = await fetch(networkRequest);

    if (response.status === 200) {
      await cache.put(event.request, response.clone());
    }

    return response;
  }
);
