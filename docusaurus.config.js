/**
 * Custom directive for @inputs - renders a "form schema" badge.
 * The SchemaForm component is injected via post-processing script
 * because the library's descriptor output appears twice (once escaped).
 */
const inputsDirective = {
  descriptor: () => undefined,
  tag: () => ({
    text: "form schema",
    classname: "primary",
  }),
};

module.exports = {
  title: 'Massdriver Docs',
  tagline: 'The internal developer platform for the AI-Native era',
  url: 'https://docs.massdriver.cloud',
  baseUrl: '/',
  favicon: 'img/favicon.ico',
  organizationName: 'massdriver-cloud',
  projectName: 'docs',
  themeConfig: {
    image: 'img/og/default.png',
    announcementBar: {
      id: 'agentic_infra',
      content:
        "🤖 &nbsp;New post! <a target='_blank' rel='noopener noreferrer' href='https://www.massdriver.cloud/blogs/development-environments-for-agentic-infrastructure'>Development Environments for Agentic Infrastructure</a> &nbsp;·&nbsp; ▶️ &nbsp;<a target='_blank' rel='noopener noreferrer' href='https://youtu.be/nsqf4TMQ2-E'>Topology builder demo</a>",
      // backgroundColor: 'var(--ifm-color-primary-lightest)',
      // textColor: '#091E42',
      isCloseable: false
    },
    metadata: [
      { name: 'twitter:card', content: 'summary_large_image' },
      {
        name: 'keywords',
        content: 'massdriver, mass driver, internal developer platform, '
      }
    ],
    prism: {
      theme: require('./src/theme/prismThemes').light,
      darkTheme: require('./src/theme/prismThemes').dark,
      additionalLanguages: ['yaml', 'hcl', 'shell-session', 'docker', 'ini', 'bicep']
    },
    navbar: {
      title: '',
      logo: {
        alt: 'Massdriver v2.2',
        src: 'img/logo-black.svg',
        srcDark: 'img/logo-white.svg',
        height: '28px'
      },
      items: [
        {
          href: 'https://join.slack.com/t/massdrivercommunity/shared_invite/zt-1smvckvdj-jVFpBG2jF5XiYzX2njDCWA',
          label: 'Slack',
          position: 'right'
        },
        {
          href: 'https://github.com/massdriver-cloud',
          label: 'GitHub',
          position: 'right'
        }
      ]
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Community',
          items: [
            {
              label: 'Stack Overflow',
              href: 'https://stackoverflow.com/questions/tagged/massdriver'
            },
            {
              label: 'Twitter',
              href: 'https://twitter.com/massdriver'
            },
            {
              label: 'Slack',
              href: 'https://join.slack.com/t/massdrivercommunity/shared_invite/zt-1smvckvdj-jVFpBG2jF5XiYzX2njDCWA'
            }
          ]
        },
        {
          title: 'More',
          items: [
            {
              label: 'YouTube Demos & Quick Starts',
              href: 'https://www.youtube.com/channel/UCfj8P7MJcdlem2DJpvymtaQ'
            },
            {
              label: 'Blog',
              href: 'https://blog.massdriver.cloud'
            },
            {
              label: 'GitHub',
              href: 'https://github.com/massdriver-cloud'
            }
          ]
        }
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Massdriver, Inc.`
    }
  },
  plugins: [
    [
      // https://github.com/cmfcmf/docusaurus-search-local
      '@cmfcmf/docusaurus-search-local',
      {
        indexDocs: true,
        indexBlog: false
      }
    ],
    [
      "@graphql-markdown/docusaurus",
      {
        id: "graphql",
        schema: "./schema/schema.graphql",
        rootPath: "./docs",
        baseURL: "api/graphql",
        homepage: "./docs/api/graphql/graphql.md",
        printer: require.resolve("./src/graphql-markdown-printer"),
        docOptions: {
          frontMatter: {
            pagination_next: null,
            pagination_prev: null,
            hide_table_of_contents: true,
          },
          index: true,
        },
        loaders: {
          GraphQLFileLoader: "@graphql-tools/graphql-file-loader"
        },
        printTypeOptions: {
          deprecated: "group",
        },
        diffMethod: "SCHEMA-HASH",
        customDirective: {
          inputs: inputsDirective,
        },
      },
    ],    
    [
      'posthog-docusaurus',
      {
        apiKey: 'phc_BZ07WXSgkr8JqwgfZoZOga1C7twF2jOcCc6rmaQF2aY',
        appUrl: 'https://app.posthog.com', // optional
        enableInDevelopment: false // optional
        // other options are passed to posthog-js init as is
      }
    ]
  ],
  themes: ['@docusaurus/theme-mermaid'],
  markdown: {
    mermaid: true,
  },
  presets: [
    [
      '@docusaurus/preset-classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: require.resolve('./sidebars.js'),
          editUrl: 'https://github.com/massdriver-cloud/docs/edit/main/'
        },
        blog: false,
        theme: {
          customCss: require.resolve('./src/css/custom.css')
        },
        gtag: {
          trackingID: 'G-8SSC1M0KC7',
          anonymizeIP: true
        },
        googleTagManager: {
          containerId: 'GTM-KCXLG6S'
        }
      }
    ]
  ],
  scripts: [
    {
      src: '/js/chatwoot.js',
      async: true
    }
  ]
}
