export function positionPanel(anchor,width,height,viewport,align='end'){
 const margin=12,gap=8,leftEdge=viewport.left+margin,rightEdge=viewport.left+viewport.width-margin,topEdge=viewport.top+margin,bottomEdge=viewport.top+viewport.height-margin;
 const panelWidth=Math.min(width,Math.max(0,rightEdge-leftEdge));
 const left=Math.max(leftEdge,Math.min(align==='start'?anchor.left:anchor.left+anchor.width-panelWidth,rightEdge-panelWidth));
 const below=Math.max(0,bottomEdge-anchor.top-anchor.height-gap),above=Math.max(0,anchor.top-gap-topEdge);
 const side=below<height&&above>below?'top':'bottom';
 const maxHeight=Math.min(height,side==='top'?above:below);
 const top=Math.max(topEdge,Math.min(side==='top'?anchor.top-gap-maxHeight:anchor.top+anchor.height+gap,bottomEdge-maxHeight));
 return {left,top,width:panelWidth,maxHeight,side};
}
