import { makeTable } from '@oclif/table'

// Renders rows as a table string (headers + underline, no outer border).
// columns: array of keys or { key, name } objects.
export const renderTable = (data, columns) => makeTable({
  data,
  columns,
  borderStyle: 'headers-only-with-underline',
  headerOptions: { formatter: 'capitalCase' }
})
