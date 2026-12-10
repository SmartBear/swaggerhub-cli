import { expect, test } from '@oclif/test'
import prompts from '../../../src/support/inquirer/prompts.js'
import config from '../../../src/config/index.js'
const shubUrl = 'https://api.swaggerhub.com'

describe('valid api:publish', () => {
  test
  .stub(config, 'getConfig', stub => stub.returns({ SWAGGERHUB_URL: shubUrl }))
  .nock(`${shubUrl}`, api => api
    .put('/apis/org/api/1.0.0/settings/lifecycle', { published: true })
    .reply(200)
  )
  .stdout()
  .command(['api:publish', 'org/api/1.0.0'])
  .it('runs api:publish with identifier', ctx => {
    expect(ctx.stdout).to.contain('Published API org/api/1.0.0')
  })

  test
  .stub(config, 'getConfig', stub => stub.returns({ SWAGGERHUB_URL: shubUrl }))
  .nock(`${shubUrl}`, api => api
    .put('/apis/org/api/1.0.0/settings/lifecycle', { published: true })
    .reply(424, '{ "code": 424, "message": "conflict detected"}')
  )
  .stub(prompts, 'confirm', stub => stub.returns(Promise.resolve(true)))
  .nock(`${shubUrl}`, api => api
    .put('/apis/org/api/1.0.0/settings/lifecycle?force=true', { published: true })
    .reply(200)
  )
  .stdout()
  .command(['api:publish', 'org/api/1.0.0'])
  .it('runs api:publish with enter \'Yes\' on confirmation', ctx => {
    expect(ctx.stdout).to.contain('Published API org/api/1.0.0')
  })

  test
  .stub(config, 'getConfig', stub => stub.returns({ SWAGGERHUB_URL: shubUrl }))
  .nock(`${shubUrl}`, api => api
    .put('/apis/org/api/1.0.0/settings/lifecycle?force=true', { published: true })
    .reply(200)
  )
  .stdout()
  .command(['api:publish', 'org/api/1.0.0', '--force'])
  .it('runs api:publish with force argument', ctx => {
    expect(ctx.stdout).to.contain('Published API org/api/1.0.0')
  })
})

describe('invalid apis:publish', () => {
  test
  .command(['api:publish'])
  .exit(2)
  .it('runs api:publish with no identifier provided')

  test
  .command(['api:publish', 'owner/api'])
  .exit(2)
  .it('runs api:publish without version in identifier')

  test
  .command(['api:publish', 'owner/api/version', '--testing'])
  .exit(2)
  .it('runs api:publish with unrecognised flag')

  test
  .stub(config, 'getConfig', stub => stub.returns({ SWAGGERHUB_URL: shubUrl }))
  .nock(`${shubUrl}`, api => api
    .put('/apis/org/api/1.2.3/settings/lifecycle')
    .reply(404, '{ "code": 404, "message": "Unknown API org/api:1.2.3"}')
  )
  .command(['api:publish', 'org/api/1.2.3'])
  .exit(2)
  .it('runs api:publish with invalid API version')

  test
  .stub(config, 'getConfig', stub => stub.returns({ SWAGGERHUB_URL: shubUrl }))
  .stub(prompts, 'confirm', stub => stub.returns(Promise.resolve(false)))
  .nock(`${shubUrl}`, api => api
    .put('/apis/org/api/1.2.3/settings/lifecycle')
    .reply(424, '{ "code": 424, "message": "conflict detected" }')
  )
  .stdout()
  .command(['api:publish', 'org/api/1.2.3'])
  .exit(1)
  .it('runs api:publish with \'No\' on confirmation and exits with an error code', ctx => {
    expect(ctx.stdout).to.contain('Publish cancelled. The API was not published.')
    expect(ctx.stdout).to.not.contain('Published API')
  })
})
