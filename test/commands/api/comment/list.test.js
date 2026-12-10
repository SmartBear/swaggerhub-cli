import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../../helpers/index.js'
const shubUrl = 'https://api.swaggerhub.com'
const comments = [{
  id: 'c1',
  user: { id: 'alex', active: true },
  created: '2026-01-01T10:00:00Z',
  body: 'Looks good',
  status: 'OPEN',
  range: { startLine: 7, endLine: 7, startColumn: 1, endColumn: 5, startOffset: 0, endOffset: 4 },
  replies: [{ id: 'r1', user: { id: 'sam', active: true }, created: '2026-01-02T10:00:00Z', body: 'Thanks' }]
}]

describe('valid api:comment:list', () => {
  it('prints a table of comments', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .get('/apis/org/name/1.0.0/comments')
      .reply(200, comments)

    const { stdout, error } = await runCommand(['api:comment:list', 'org/name/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('c1')
    expect(stdout).to.contain('alex')
    expect(stdout).to.contain('Looks good')
  })

  it('prints comments as JSON with --json', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .get('/apis/org/name/1.0.0/comments')
      .reply(200, comments)

    const { stdout, error } = await runCommand(['api:comment:list', 'org/name/1.0.0', '--json'])
    expect(error).to.be.undefined
    expect(JSON.parse(stdout)).to.deep.equal(comments)
  })

  it('reports when there are no comments', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .get('/apis/org/name/1.0.0/comments')
      .reply(200, [])

    const { stdout, error } = await runCommand(['api:comment:list', 'org/name/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('No comments found.')
  })

  it('reports no comments when the server answers 204 with an empty body', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .get('/apis/org/name/1.0.0/comments')
      .reply(204)

    const { stdout, error } = await runCommand(['api:comment:list', 'org/name/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('No comments found.')
  })

  it('prints an empty JSON list with --json when the server answers 204', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .get('/apis/org/name/1.0.0/comments')
      .reply(204)

    const { stdout, error } = await runCommand(['api:comment:list', 'org/name/1.0.0', '--json'])
    expect(error).to.be.undefined
    expect(JSON.parse(stdout)).to.deep.equal([])
  })
})

describe('failing api:comment:list', () => {
  it('handles 404 from api:comment:list', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}`)
      .get('/apis/org/name/1.0.0/comments')
      .reply(404, { code: 404, message: 'Not found' })

    const { error } = await runCommand(['api:comment:list', 'org/name/1.0.0'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid api:comment:list command', () => {
  it('requires an identifier', async () => {
    const { error } = await runCommand(['api:comment:list'])
    expect(error.message).to.contain('Missing 1 required arg')
  })

  it('requires a version', async () => {
    const { error } = await runCommand(['api:comment:list', 'org/name'])
    expect(error.message).to.contain('Argument must match OWNER/API_NAME/VERSION format')
  })
})
