// Marks component and props definitions as pure, so bundlers can drop the ones nothing renders.
// #__NO_SIDE_EFFECTS__ on the factories doesn't reach these calls: bundlers don't follow the functions
// genericComponent() and propsFactory() return.
export default function () {
  return {
    visitor: {
      CallExpression (path) {
        const { callee } = path.node
        const isComponent = callee.type === 'CallExpression' &&
          callee.callee.type === 'Identifier' &&
          callee.callee.name === 'genericComponent'
        const isProps = callee.type === 'Identifier' && /^make[A-Z]\w*Props$/.test(callee.name)

        if (isComponent || isProps) path.addComment('leading', '#__PURE__')
      },
    },
  }
}
