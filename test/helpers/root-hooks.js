import nock from 'nock'
import sinon from 'sinon'

// Mocha root hooks (registered in .mocharc.json). They replace the automatic
// cleanup that fancy-test did: restore sinon stubs and make sure every nock
// interceptor set up by a test was actually called.
export const mochaHooks = {
  afterEach() {
    sinon.restore()
    const pending = nock.pendingMocks()
    nock.cleanAll()
    if (pending.length) {
      throw new Error(`Not all nock interceptors were used: ${pending.join(', ')}`)
    }
  }
}
