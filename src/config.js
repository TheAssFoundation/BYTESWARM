'use strict';
// BYTE SWARM deployment configuration. The first-party cloud-save API stores only
// browser-encrypted payloads identified by anonymous cryptographic vault IDs.
window.ByteSwarmConfig=Object.freeze({
 // Code-only diagnostic switches. Normal releases keep both true; temporary URL
 // overrides (?diag-pcg=off / ?diag-shadows=off) never change saved settings.
 diagnostics:Object.freeze({pcgBackground:true,entityShadows:true}),
 cloud:Object.freeze({
  byteSwarm:Object.freeze({
   endpoint:'https://save-api.byteswarm.net/api/save',
   autoSyncMinMs:60000
  })
 })
});
