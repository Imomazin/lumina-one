export const connectorCatalog=[
 {id:'github-public',name:'GitHub · Public',mark:'GH',group:'Delivery',description:'Open issues and pull requests for a public repository.',public:true},
 {id:'world-bank',name:'World Bank',mark:'WB',group:'Market intelligence',description:'Published GDP, inflation, employment, trade and investment observations.',public:true},
 {id:'github',name:'GitHub · Private',mark:'GH',group:'Delivery',description:'Open issues and pull requests from a scoped private repository.'},
 {id:'sheets',name:'Google Sheets',mark:'GS',group:'Data & documents',description:'Rows from an explicitly approved spreadsheet range.'},
 {id:'drive',name:'Google Drive',mark:'GD',group:'Data & documents',description:'File metadata from an approved folder.'},
 {id:'microsoft',name:'Microsoft 365 / SharePoint',mark:'MS',group:'Data & documents',description:'File and folder metadata from a scoped document library.'},
 {id:'slack',name:'Slack',mark:'SL',group:'Collaboration',description:'Recent messages from an explicitly approved channel.'},
 {id:'notion',name:'Notion',mark:'N',group:'Data & documents',description:'Text blocks from an approved page.'},
 {id:'jira',name:'Jira Cloud',mark:'JI',group:'Delivery',description:'Issue summaries, priorities and states from one project.'},
 {id:'linear',name:'Linear',mark:'LI',group:'Delivery',description:'Issue records visible to the scoped read-only API key.'},
 {id:'asana',name:'Asana',mark:'AS',group:'Delivery',description:'Open tasks and due dates from an approved project.'},
 {id:'airtable',name:'Airtable',mark:'AT',group:'Data & documents',description:'Approved record title field from one table.'},
 {id:'hubspot',name:'HubSpot',mark:'HS',group:'Commercial intelligence',description:'Deal names, stages, amounts and close dates from a scoped CRM token.'}
] as const
export const indicators=[['NY.GDP.MKTP.KD.ZG','GDP growth (%)'],['FP.CPI.TOTL.ZG','Inflation (%)'],['SL.UEM.TOTL.ZS','Unemployment (%)'],['NE.TRD.GNFS.ZS','Trade (% GDP)'],['BX.KLT.DINV.WD.GD.ZS','FDI net inflows (% GDP)']] as const
