import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import { stubConfig } from '../../../helpers/index.js'

const apiPath = 'example-org/example-api/example-ver'
const heading = '  Line   Severity   Description\n ──────────────────────────────────────\n'

const stubEnvUrl = SWAGGERHUB_URL => sinon.stub(process, 'env').value({ ...process.env, SWAGGERHUB_URL })

describe('invalid api:validate', () => {

  it('not found returned when fetching validation result of a non existing API', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}`)
      .reply(404, {
        code: 404,
        message: `SPEC ${apiPath} not found.`
      })

    const { error } = await runCommand(['api:validate', apiPath])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('not enabled returned when fetching validation result an existing', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}`)
      .reply(200, {
        code: 200
      })
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}/standardization`)
      .reply(404, {
        code: 404,
        message: `Org Standardization not enabled for ${apiPath.split('/')[0]}`
      })

    const { error } = await runCommand(['api:validate', apiPath])
    expect(error?.oclif?.exit).to.equal(0)
  })

  it('an error is returned when user has no permission to access API', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}`)
      .reply(200, {
        code: 200
      })
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}/standardization`)
      .reply(403, {
        code: 403
      })

    const { error } = await runCommand(['api:validate', apiPath])
    expect(error?.oclif?.exit).to.equal(0)
  })

  it('not found returned when fetching default version of API', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath.substring(0, apiPath.lastIndexOf('/'))}/settings/default`)
      .reply(404, { message: 'Unknown API org1/api2' })

    const { error } = await runCommand(['api:validate', apiPath.substring(0, apiPath.lastIndexOf('/'))])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('should not display output if fallback endpoint returns 404', async () => {
    stubEnvUrl('https://example.com/v1')
    nock('https://example.com/v1/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}`)
      .reply(200, {
        code: 200
      })
    nock('https://example.com/v1/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}/standardization`)
      .reply(404)
    nock('https://example.com/v1/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}/validation`)
      .reply(404)

    const { stdout, error } = await runCommand(['api:validate', apiPath])
    expect(error?.oclif?.exit).to.equal(0)
    expect(stdout).to.not.contains(`${heading}`)
  })
})

describe('valid api:validate for swaggerhub on-premise <= 2.4.1', () => {
  const description = 'sample description'
  const line = 10
  const severity = 'warning'

  it('should fall back to legacy /validation endpoint and return errors', async () => {
    stubEnvUrl('https://example.com/v1')
    nock('https://example.com/v1/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}`)
      .reply(200, {
        code: 200
      })
    nock('https://example.com/v1/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}/standardization`)
      .reply(200, {
        validation: []
      })
    nock('https://example.com/v1/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}/validation`)
      .reply(200, {
        validation: [
          { line, description, severity }
        ]
      })

    const { stdout, error } = await runCommand(['api:validate', apiPath])
    expect(error?.oclif?.exit).to.equal(0)
    expect(stdout).to.contain(`${heading}  ${line}     ${severity}    ${description}`)
  })
})

describe('valid api:validate', () => {
  const description = 'sample description'
  const line = 10

  beforeEach(() => stubConfig())

  const mockValidation = validation => {
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}`)
      .reply(200, {
        code: 200
      })
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${apiPath}/standardization`)
      .reply(200, { validation })
  }

  describe('with critical errors present', () => {
    const severity = 'critical'

    describe('without -c flag', () => {
      it('should return validation errors, one per line, with exit code 0', async () => {
        mockValidation([{ line, description, severity }])

        const { stdout, error } = await runCommand(['api:validate', apiPath])
        expect(error?.oclif?.exit).to.equal(0)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}   ${description}`)
      })
    })

    describe('with -c flag', () => {
      it('should return validation errors, one per line, with exit code 1', async () => {
        mockValidation([{ line, description, severity }])

        const { stdout, error } = await runCommand(['api:validate', '-c', apiPath])
        expect(error?.oclif?.exit).to.equal(1)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}   ${description}`)
      })
    })

    describe('with --fail-on-critical flag', () => {
      it('should return validation errors, one per line, with exit code 1', async () => {
        mockValidation([{ line, description, severity }])

        const { stdout, error } = await runCommand(['api:validate', '--fail-on-critical', apiPath])
        expect(error?.oclif?.exit).to.equal(1)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}   ${description}`)
      })
    })
  })

  describe('without critical errors present', () => {
    const severity = 'WARNING'

    describe('without -c flag', () => {
      it('should return warning validation errors, one per line, with exit code 0', async () => {
        mockValidation([{ line, description, severity }])

        const { stdout, error } = await runCommand(['api:validate', apiPath])
        expect(error?.oclif?.exit).to.equal(0)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}    ${description}`)
      })
    })

    describe('with -c flag', () => {
      it('should return warning validation errors, one per line, with exit code 0', async () => {
        mockValidation([{ line, description, severity }])

        const { stdout, error } = await runCommand(['api:validate', '-c', apiPath])
        expect(error?.oclif?.exit).to.equal(0)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}    ${description}`)
      })
    })

    describe('with --fail-on-critical flag', () => {
      it('should return warning validation errors, one per line, with exit code 0', async () => {
        mockValidation([{ line, description, severity }])

        const { stdout, error } = await runCommand(['api:validate', '--fail-on-critical', apiPath])
        expect(error?.oclif?.exit).to.equal(0)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}    ${description}`)
      })
    })
  })

  describe('when no standardization errors present', () => {
    it('should return empty result as there is no error', async () => {
      mockValidation([])

      const { stdout, error } = await runCommand(['api:validate', apiPath])
      expect(error?.oclif?.exit).to.equal(0)
      expect(stdout).to.contain('')
    })

    it('should resolve version and return empty result as there is no error', async () => {
      nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
        .get(`/${apiPath}`)
        .reply(200, {
          code: 200
        })
      nock('https://api.swaggerhub.com/apis')
        .get(`/${apiPath.substring(0, apiPath.lastIndexOf('/'))}/settings/default`)
        .reply(200, {
          version: apiPath.substring(apiPath.lastIndexOf('/') + 1)
        })
        .get(`/${apiPath}/standardization`)
        .reply(200, {
          validation: []
        })

      const { stdout, error } = await runCommand(['api:validate', apiPath.substring(0, apiPath.lastIndexOf('/'))])
      expect(error?.oclif?.exit).to.equal(0)
      expect(stdout).to.contain('')
    })
  })
})
