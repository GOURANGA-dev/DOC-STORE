/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "bfe1058bf6f375b130547083262aaed5"
  }, {
    "url": "pwa-512x512.png",
    "revision": "c0dd5643f3d7936f748ce1c55514819c"
  }, {
    "url": "pwa-192x192.png",
    "revision": "e25d586687bc82dde1ca9398c5ad7e78"
  }, {
    "url": "index.html",
    "revision": "c7c5c88db3806f408720af78582ba8f0"
  }, {
    "url": "icon.svg",
    "revision": "e4ff8f65fa80dc40e54854dab34172a0"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "affb4031e11b45b5b603302f730f00fe"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/purify.es-BE41VYJF.js",
    "revision": null
  }, {
    "url": "assets/index.es-03AXCRmX.js",
    "revision": null
  }, {
    "url": "assets/index-CY68FRTK.css",
    "revision": null
  }, {
    "url": "assets/index-8hP6JaZu.js",
    "revision": null
  }, {
    "url": "assets/html2canvas-BxYDSfBD.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "affb4031e11b45b5b603302f730f00fe"
  }, {
    "url": "icon.svg",
    "revision": "e4ff8f65fa80dc40e54854dab34172a0"
  }, {
    "url": "pwa-192x192.png",
    "revision": "e25d586687bc82dde1ca9398c5ad7e78"
  }, {
    "url": "pwa-512x512.png",
    "revision": "c0dd5643f3d7936f748ce1c55514819c"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "bfe1058bf6f375b130547083262aaed5"
  }, {
    "url": "manifest.webmanifest",
    "revision": "f29d3f828f32beda5b1d2e0bee80711f"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
