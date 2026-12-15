//
// Place to add chai/mocha plugins
//

const chai = require('chai');
// sinon-chai v4+ is ESM-only; require() returns the module namespace
const sinonChai = require('sinon-chai').default;

chai.use(sinonChai);
