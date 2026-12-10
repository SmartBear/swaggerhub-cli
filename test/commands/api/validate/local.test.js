import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../../helpers/index.js'

const orgName = 'example-org'
const apiPath = './test/resources/valid_api.yaml'
const jsonApiPath = './test/resources/valid_api.json'
const heading = '  Line   Severity   Description\n ──────────────────────────────────────\n'

describe('invalid api:validate:local command issues', () => {
  it('runs api:validate:local with no flags provided', async () => {
    const { error } = await runCommand(['api:validate:local'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:create with no required --organization flag', async () => {
    const { error } = await runCommand(['api:create', '-f', apiPath])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:create with no required --file flag', async () => {
    const { error } = await runCommand(['api:create', '-o', orgName])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid api:validate:local file issues', () => {
  it('runs api:create with file not found', async () => {
    const { error } = await runCommand(['api:validate:local', '-o', orgName, '-f', 'test/resources/missing_file.yaml'])
    expect(error?.message).to.contain('File \'test/resources/missing_file.yaml\' not found')
  })

  it('runs api:create with incorrectly formatted file', async () => {
    const { error } = await runCommand(
      ['api:validate:local', '-o', orgName, '-f', 'test/resources/invalid_format.yaml']
    )
    expect(error?.message).to.contain('There was a problem parsing test/resources/invalid_format.yaml.')
  })

  it('runs api:create with file missing specification', async () => {
    const { error } = await runCommand(
      ['api:validate:local', '-o', orgName, '-f', 'test/resources/missing_oas_version.yaml']
    )
    expect(error?.message).to.contain('Cannot determine specification from file')
  })

  it('runs api:create with file missing version', async () => {
    const { error } = await runCommand(
      ['api:validate:local', '-o', orgName, '-f', 'test/resources/missing_version.yaml']
    )
    expect(error?.message).to.contain('Cannot determine version from file')
  })
})

describe('valid api:validate:local', () => {
  const description = 'sample description'
  const line = 10

  beforeEach(() => stubConfig())

  describe('with critical errors present', () => {
    const severity = 'critical'

    describe('without -c flag', () => {
      it('should return validation errors, one per line, with exit code 0', async () => {
        nock('https://api.swaggerhub.com/standardization')
          .post(`/${orgName}/scan`)
          .matchHeader('Content-Type', 'application/yaml')
          .reply(200, {
            validation: [
              { line, description, severity }
            ]
          })

        const { stdout, error } = await runCommand([
          'api:validate:local', '-o', orgName, '-f', apiPath
        ])
        expect(error?.oclif?.exit).to.equal(0)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}   ${description}`)
      })
    })

    describe('with -c flag', () => {
      it('should return validation errors, one per line, with exit code 1', async () => {
        nock('https://api.swaggerhub.com/standardization')
          .post(`/${orgName}/scan`)
          .reply(200, {
            validation: [
              { line, description, severity }
            ]
          })

        const { stdout, error } = await runCommand([
          'api:validate:local', '-c', '-o', orgName, '-f', apiPath, '-c'
        ])
        expect(error?.oclif?.exit).to.equal(1)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}   ${description}`)
      })
    })

    describe('with --fail-on-critical flag', () => {
      it('should return validation errors, one per line, with exit code 1', async () => {
        nock('https://api.swaggerhub.com/standardization')
          .post(`/${orgName}/scan`)
          .reply(200, {
            validation: [
              { line, description, severity }
            ]
          })

        const { stdout, error } = await runCommand([
          'api:validate:local', '--fail-on-critical', '-o', orgName, '-f', apiPath, '--fail-on-critical'
        ])
        expect(error?.oclif?.exit).to.equal(1)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}   ${description}`)
      })
    })
  })

  describe('without critical errors present', () => {
    const severity = 'WARNING'

    describe('without -c flag', () => {
      it('should return warning validation errors, one per line, with exit code 0', async () => {
        nock('https://api.swaggerhub.com/standardization')
          .post(`/${orgName}/scan`)
          .reply(200, {
            validation: [
              { line, description, severity }
            ]
          })

        const { stdout, error } = await runCommand(['api:validate:local', '-o', orgName, '-f', apiPath])
        expect(error?.oclif?.exit).to.equal(0)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}    ${description}`)
      })
    })

    describe('with -c flag', () => {
      it('should return warning validation errors, one per line, with exit code 0', async () => {
        nock('https://api.swaggerhub.com/standardization')
          .post(`/${orgName}/scan`)
          .reply(200, {
            validation: [
              { line, description, severity }
            ]
          })

        const { stdout, error } = await runCommand(['api:validate:local', '-c', '-o', orgName, '-f', apiPath])
        expect(error?.oclif?.exit).to.equal(0)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}    ${description}`)
      })
    })

    describe('with --fail-on-critical flag', () => {
      it('should return warning validation errors, one per line, with exit code 0', async () => {
        nock('https://api.swaggerhub.com/standardization')
          .post(`/${orgName}/scan`)
          .reply(200, {
            validation: [
              { line, description, severity }
            ]
          })

        const { stdout, error } = await runCommand([
          'api:validate:local', '--fail-on-critical', '-o', orgName, '-f', apiPath
        ])
        expect(error?.oclif?.exit).to.equal(0)
        expect(stdout).to.contain(`${heading}  ${line}     ${severity}    ${description}`)
      })
    })
  })

  describe('when no standardization errors present', () => {
    it('should return empty result as there is no error', async () => {
      nock('https://api.swaggerhub.com/standardization')
        .post(`/${orgName}/scan`)
        .reply(200, {
          validation: []
        })

      const { stdout, error } = await runCommand(['api:validate:local', '-o', orgName, '-f', apiPath])
      expect(error?.oclif?.exit).to.equal(0)
      expect(stdout).to.not.contains(heading)
    })
  })

  describe('when sending a JSON file', () => {
    const severity = 'WARNING'

    it('should return warning validation errors, one per line, with exit code 0', async () => {
      nock('https://api.swaggerhub.com/standardization')
        .post(`/${orgName}/scan`)
        .reply(200, {
          validation: [
            { line, description, severity }
          ]
        })

      const { stdout, error } = await runCommand(['api:validate:local', '-o', orgName, '-f', jsonApiPath])
      expect(error?.oclif?.exit).to.equal(0)
      expect(stdout).to.contain(`${heading}  ${line}     ${severity}    ${description}`)
    })
  })
})
