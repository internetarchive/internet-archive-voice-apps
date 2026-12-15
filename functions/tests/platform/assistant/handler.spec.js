const { expect } = require('chai');
const rewire = require('rewire');
const sinon = require('sinon');

const errors = require('../../../src/errors');
const handlerBuilder = rewire('../../../src/platform/assistant/handler');

const { buildIntentRequest, MockResponse } = require('../../_utils/mocking');
const { wait } = require('../../_utils/wait');

describe('platform', () => {
  describe('assistant', () => {
    let actions;
    let res;
    let firestore;
    let functions, admin;
    let adminInitStub;

    before(function () {
      this.timeout(3000);
      res = new MockResponse();
      admin = require('firebase-admin');
      adminInitStub = sinon.stub(admin, 'initializeApp');
      functions = require('firebase-functions');
      // functions.config is a non-configurable getter, so sinon can't stub it;
      // instead preset the cached value that config() returns.
      functions.config.singleton = require('../../.runtimeconfig.json');
    });

    after(() => {
      delete functions.config.singleton;
      adminInitStub.restore();
    });

    beforeEach(() => {
      res = new MockResponse();
      actions = {
        'global-error': { default: require('../../../src/actions/global-error').handler },
        'http-request-error': { default: require('../../../src/actions/http-request-error').handler },
        unhandled: { default: require('../../../src/actions/unhandled').handler }
      };

      firestore = {};
      firestore.collection = sinon.stub().returns(firestore);
      firestore.doc = sinon.stub().returns(firestore);
      firestore.get = sinon.stub().returns(firestore);
      firestore.set = sinon.stub().returns(firestore);
      firestore.data = sinon.spy();

      handlerBuilder.__set__('dbConnector', {
        connect: sinon.stub().returns(firestore),
      });
    });

    describe('handler', () => {
      it('should warn in case of missed action', () => {
        const warning = sinon.spy();
        handlerBuilder.__set__('warning', warning);

        const handler = handlerBuilder(actions);
        const action = 'on-definitely-uncovered-action';

        handler(buildIntentRequest({
          action,
          lastSeen: null,
        }), res);

        return wait()
          .then(() => {
            expect(warning).to.be.called;
            expect(warning.getCall(0).args[0]).to.includes(action);
          });
      });

      it('should gracefully ask in case of missed action', () => {
        const warning = sinon.spy();
        handlerBuilder.__set__('warning', warning);

        const handler = handlerBuilder(actions);
        const action = 'on-definitely-uncovered-action';

        handler(buildIntentRequest({
          action,
          lastSeen: null,
        }), res);

        return wait()
          .then(() => {
            expect(res.speech()).to.includes('Sorry, I didn\'t get that. You can say help for examples.');
          });
      });

      [
        'global-error',
        'http-request-error',
        'unhandled',
      ].forEach((action) => {
        it(`should warn in case of missed ${action} action`, () => {
          const warning = sinon.spy();
          handlerBuilder.__set__('warning', warning);
          delete actions[action];
          handlerBuilder(actions);
          expect(warning).to.have.been.called;
        });
      });

      it('should gracefully prompt user in case of http error inside of a handler', () => {
        actions['on-action'] = {
          default: () => {
            throw new errors.HTTPError();
          },
        };

        const handler = handlerBuilder(actions);
        handler(buildIntentRequest({
          action: 'on-action',
          lastSeen: null,
        }), res);

        return wait()
          .then(() => {
            expect(res.speech()).to.includes(
              'We are experiencing technical difficulties on the Archive server. ' +
              'Please try again in a bit, or try a different request.'
            );
          });
      });
    });
  });
});
