import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validOrgName = 'MyTestOrg'
const shubUrl = 'https://test.api.swaggerhub.com'
const projectsResponse = {
    'projects': [
        {
            'name': 'test_project_1',
            'owner': validOrgName,
            'description': 'test description',
            'apis': ['testapi1'],
            'domains': ['testdomain1']
        },
        {
            'name': 'test_project_2',
            'owner': validOrgName,
            'description': 'test description',
            'apis': ['testapi2'],
            'domains': []
        },
    ]
}

describe('valid project:list', () => {
    it('runs project:list with no arguments and finds no projects', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get('/')
            .reply(200, { 'projects': [] })

        const { stdout, error } = await runCommand(['project:list'])
        expect(error).to.be.undefined
        expect(stdout).to.contain('No projects found.')
    })

    it('runs project:list with no arguments ands finds 2 projects', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get('/')
            .reply(200, projectsResponse)

        const { stdout, error } = await runCommand(['project:list'])
        expect(error).to.be.undefined
        expect(stdout).to.contain('test_project_1')
        expect(stdout).to.contain('test_project_2')
    })

    it('renders multiple apis and domains as comma-separated values', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get('/')
            .reply(200, {
                projects: [{
                    name: 'multi',
                    owner: validOrgName,
                    description: 'd',
                    apis: ['api1', 'api2'],
                    domains: ['dom1', 'dom2']
                }]
            })

        const { stdout, error } = await runCommand(['project:list'])
        expect(error).to.be.undefined
        expect(stdout).to.contain('api1,api2')
        expect(stdout).to.contain('dom1,dom2')
    })

    it('runs project:list with org name', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get(`/${validOrgName}`)
            .reply(200, projectsResponse)

        const { stdout, error } = await runCommand(['project:list', validOrgName])
        expect(error).to.be.undefined
        expect(stdout).to.contain('test_project_1')
        expect(stdout).to.contain('test_project_2')
    })

    const queryTest = async (flags, query) => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get(`/${validOrgName}`)
            .query(query)
            .reply(200, projectsResponse)

        const { stdout, error } = await runCommand(['project:list', validOrgName, ...flags])
        expect(error).to.be.undefined
        return stdout
    }

    it('passes --limit as a query param', async () => {
        expect(await queryTest(['--limit', '5'], { limit: 5 })).to.contain('test_project_1')
    })

    it('accepts -l as shorthand for --limit', async () => {
        expect(await queryTest(['-l', '5'], { limit: 5 })).to.contain('test_project_1')
    })

    it('passes --page as a query param', async () => {
        expect(await queryTest(['--page', '2'], { page: 2 })).to.contain('test_project_1')
    })

    it('passes --order as a query param', async () => {
        expect(await queryTest(['--order', 'DESC'], { order: 'DESC' })).to.contain('test_project_1')
    })

    it('passes combined paging flags', async () => {
        const flags = ['--limit', '2', '--page', '1', '--order', 'ASC']
        const stdout = await queryTest(flags, { limit: 2, page: 1, order: 'ASC' })
        expect(stdout).to.contain('test_project_2')
    })

    it('prints no projects message for an empty page', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`, { reqheaders: { accept: 'application/json' } })
            .get(`/${validOrgName}`)
            .query({ page: 3 })
            .reply(200, { projects: [] })

        const { stdout, error } = await runCommand(['project:list', validOrgName, '--page', '3'])
        expect(error).to.be.undefined
        expect(stdout).to.contain('No projects found.')
    })
})

describe('invalid project:list', () => {
    it('rejects an invalid --order', async () => {
        const { error } = await runCommand(['project:list', '--order', 'SIDEWAYS'])
        expect(error).to.exist
        expect(error.message).to.contain('Expected --order=SIDEWAYS')
    })

    it('rejects --limit below 1', async () => {
        const { error } = await runCommand(['project:list', '--limit', '0'])
        expect(error).to.exist
        expect(error.message).to.contain('Expected an integer greater than or equal to 1')
    })

    it('rejects --limit above 100', async () => {
        const { error } = await runCommand(['project:list', '--limit', '101'])
        expect(error).to.exist
        expect(error.message).to.contain('Expected an integer less than or equal to 100')
    })
})
