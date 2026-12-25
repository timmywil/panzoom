/**
 * Determine if an element is attached to the DOM
 * Panzoom requires this so events work properly
 */
export default function isAttached(node: Node) {
  let currentNode = node
  while (currentNode && currentNode.parentNode) {
    const parent = currentNode.parentNode
    if (parent === node.ownerDocument) return true
    // ShadowRoot instances from another window have a different constructor.
    currentNode =
      parent.nodeType === 11 && (parent as ShadowRoot).host ? (parent as ShadowRoot).host : parent
  }
  return false
}
