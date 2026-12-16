const assert=require('node:assert/strict'), D=require('./dsp.js');
const x=D.synthetic(), good=D.simulate(x), bad=D.simulate(x,{lead:0,latency:10,mismatch:1.5});
assert.equal(x.length,64000);assert.ok(good.db>6,good.db);assert.ok(Number.isFinite(bad.db));assert.ok(good.db>bad.db);
assert.equal(D.simulate(new Float32Array(500)).db,null);assert.equal(D.resample(new Float32Array(48000),48000).length,8000);
assert.ok(good.after.every(Number.isFinite));console.log({ideal:good.db, adverse:bad.db, tests:'passed'});
