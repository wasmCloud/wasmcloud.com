// @ts-check

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  tutorialSidebar: [
    {
      type: 'html',
      value: 'Get Started',
      className: 'sidebar-section-header',
    },
    'index',
    'installation',
    'verify-releases',
    {
      type: 'category',
      label: 'Quickstart',
      link: { type: 'doc', id: 'quickstart/index' },
      items: [
        'quickstart/develop-a-webassembly-component',
        'quickstart/deploy-a-webassembly-workload',
      ],
    },

    {
      type: 'html',
      value: 'Platform',
      className: 'sidebar-section-header',
    },
    {
      type: 'category',
      label: 'Overview',
      link: { type: 'doc', id: 'overview/index' },
      items: [
        {
          type: 'category',
          label: 'Workloads',
          link: { type: 'doc', id: 'overview/workloads/index' },
          items: [
            'overview/workloads/components',
            'overview/workloads/services',
          ],
        },
        {
          type: 'category',
          label: 'Hosts',
          link: { type: 'doc', id: 'overview/hosts/index' },
          items: [
            'overview/hosts/plugins',
            'overview/hosts/trigger-services',
          ],
        },
        'overview/interfaces',
        'overview/transport',
        'overview/packaging',
      ],
    },
    {
      type: 'category',
      label: 'Wasm Shell (wash) CLI',
      link: { type: 'doc', id: 'wash/index' },
      items: [
        'wash/commands',
        'wash/config',
        'wash/registries',
        'wash/faq',
      ],
    },
    {
      type: 'category',
      label: 'Runtime',
      link: { type: 'doc', id: 'runtime/index' },
      items: [
        'runtime/creating-host-plugins',
        'runtime/creating-host-component-plugins',
        'runtime/building-custom-hosts',
        'runtime/washlet',
      ],
    },
    {
      type: 'category',
      label: 'Kubernetes Operator',
      link: { type: 'doc', id: 'kubernetes-operator/index' },
      items: [
        {
          type: 'category',
          label: 'Operator Manual',
          items: [
            'kubernetes-operator/operator-manual/overview',
            'kubernetes-operator/operator-manual/helm-values',
            'kubernetes-operator/operator-manual/cicd',
            'kubernetes-operator/operator-manual/autoscaling',
            'kubernetes-operator/operator-manual/concurrency-and-connections',
            'kubernetes-operator/operator-manual/telemetry',
            'kubernetes-operator/operator-manual/roles-and-rolebindings',
            'kubernetes-operator/operator-manual/secrets-and-configuration',
            'kubernetes-operator/operator-manual/private-registries',
            'kubernetes-operator/operator-manual/filesystems-and-volumes',
            'kubernetes-operator/operator-manual/lightweight-deployments',
          ],
        },
        'kubernetes-operator/workload-security',
        'kubernetes-operator/crds',
        'kubernetes-operator/host-interface-configuration',
        'kubernetes-operator/api-reference',
      ],
    },

    {
      type: 'html',
      value: 'Developer Guide',
      className: 'sidebar-section-header',
    },
    {
      type: 'doc',
      id: 'wash/developer-guide/index',
      label: 'Introduction',
    },
    {
      type: 'category',
      label: 'Developing Workloads',
      items: [
        {
          type: 'doc',
          id: 'wash/developer-guide/build-and-publish',
          label: 'Building and Publishing Components',
        },
        'wash/developer-guide/managing-wit-dependencies',
        'wash/developer-guide/create-services',
        'wash/developer-guide/network-access-and-socket-isolation',
        'wash/developer-guide/debugging-components',
        'wash/developer-guide/useful-webassembly-tools',
      ],
    },
    {
      type: 'category',
      label: 'Language Support',
      link: { type: 'doc', id: 'wash/developer-guide/language-support/index' },
      items: [
        {
          type: 'category',
          label: 'Rust Language Guide',
          link: { type: 'doc', id: 'wash/developer-guide/language-support/rust/index' },
          items: [
            'wash/developer-guide/language-support/rust/key-value-storage',
            'wash/developer-guide/language-support/rust/messaging',
            'wash/developer-guide/language-support/rust/filesystem',
            'wash/developer-guide/language-support/rust/configuration',
          ],
        },
        {
          type: 'category',
          label: 'TypeScript Language Guide',
          link: { type: 'doc', id: 'wash/developer-guide/language-support/typescript/index' },
          items: [
            'wash/developer-guide/language-support/typescript/key-value-storage',
            'wash/developer-guide/language-support/typescript/blob-storage',
            'wash/developer-guide/language-support/typescript/messaging',
            'wash/developer-guide/language-support/typescript/filesystem',
            'wash/developer-guide/language-support/typescript/configuration',
          ],
        },
        'wash/developer-guide/language-support/go/index',
      ],
    },
    'examples',
    {
      type: 'category',
      label: 'Recipes',
      link: { type: 'doc', id: 'recipes/index' },
      items: [
        'recipes/plugin-or-service',
        'recipes/tls-bring-your-own-certificates',
        'recipes/expose-workload-via-kubernetes-service',
        'recipes/inject-configuration-from-configmaps-and-secrets',
        'recipes/connect-a-component-to-multiple-backends',
      ],
    },

    {
      type: 'html',
      value: 'Reference',
      className: 'sidebar-section-header',
    },
    'glossary',
    'faq',
    'troubleshooting',
    'migration',

    {
      type: 'html',
      value: 'Community',
      className: 'sidebar-section-header',
    },
    'governance',
    {
      type: 'category',
      label: 'Contributing',
      link: { type: 'doc', id: 'contributing/index' },
      items: [
        'contributing/contributing-guide',
        'contributing/documentation',
      ],
    },
    {
      type: 'link',
      label: 'Maintainers',
      href: '/people/',
    },
    {
      type: 'link',
      label: 'Roadmap ↗',
      href: 'https://github.com/orgs/wasmCloud/projects/7',
    },
  ],
};

module.exports = sidebars;
