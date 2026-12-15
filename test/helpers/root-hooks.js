import nock from 'nock'
import sinon from 'sinon'

// Local runs fail bc of colors
process.env.FORCE_COLOR = '0'
process.env.NO_COLOR = '1'

// Mocha root hooks (registered in .mocharc.json). They replace the automatic
// cleanup that fancy-test did: restore sinon stubs and make sure every nock
// interceptor set up by a test was actually called.
export const mochaHooks = {
  beforeAll() {
    nock.disableNetConnect()
  },
  afterAll() {
    nock.enableNetConnect()
  },
  afterEach() {
    sinon.restore()
    const pending = nock.pendingMocks()
    nock.cleanAll()
    if (pending.length) {
      throw new Error(`Not all nock interceptors were used: ${pending.join(', ')}`)
    }
  }
}
