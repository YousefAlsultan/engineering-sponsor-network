import test from 'node:test';import assert from 'node:assert/strict';
import {officialUrl,sponsorUrl} from '../src/lib/sponsor-view.ts';
test('SVE application gating fails closed and new programs have a runtime detail route',()=>{const record={id:'sve-example',fields:{'Official Sponsorship URL':'https://acme.com/apply','SVE Managed':true,'SVE Application Enabled':false}};assert.equal(officialUrl(record),'');assert.equal(sponsorUrl(record),'/sponsor?id=sve-example');assert.equal(officialUrl({...record,fields:{...record.fields,'SVE Application Enabled':true}}),'https://acme.com/apply');});
