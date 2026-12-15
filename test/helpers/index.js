import sinon from 'sinon'
import config from '../../src/config/index.js'

export const stubConfig = (SWAGGERHUB_URL = 'https://api.swaggerhub.com', extra = {}) =>
  sinon.stub(config, 'getConfig').returns({ SWAGGERHUB_URL, ...extra })
