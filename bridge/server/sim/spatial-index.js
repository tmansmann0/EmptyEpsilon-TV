// A deterministic, read-only point grid for simulation queries.
export function pointIndex(objects, cellSize = 50) {
  const cells = new Map();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const object of objects) {
    const x = Math.floor(object.x / cellSize), y = Math.floor(object.y / cellSize);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    minX = Math.min(minX,x); maxX = Math.max(maxX,x);
    minY = Math.min(minY,y); maxY = Math.max(maxY,y);
    const key = x + ':' + y;
    let entries = cells.get(key);
    if (!entries) cells.set(key,entries=[]);
    entries.push(object);
  }
  return (center,range) => {
    if (!center || !cells.size) return [];
    const left = Math.max(minX,Math.floor((center.x-range)/cellSize));
    const right = Math.min(maxX,Math.floor((center.x+range)/cellSize));
    const bottom = Math.max(minY,Math.floor((center.y-range)/cellSize));
    const top = Math.min(maxY,Math.floor((center.y+range)/cellSize));
    if (left>right || bottom>top) return [];
    // Broad relay searches spanning most of the index are cheaper as
    // a linear scan, avoiding temporary arrays and sorting.
    if ((right-left+1)*(top-bottom+1) >= cells.size*.8) return objects;
    const result=[];
    for (let x=left; x<=right; x++) for (let y=bottom; y<=top; y++) {
      const entries=cells.get(x+':'+y);
      if (entries) result.push(...entries);
    }
    return result;
  };
}

const intersects = (a,b) => a.minX<=b.maxX && b.minX<=a.maxX && a.minY<=b.maxY && b.minY<=a.maxY;

// Dynamic swept bounds used by the continuous collision solver. A very
// large body (planet, exceptional warp movement) goes in a separate list
// instead of occupying thousands of ordinary hull-sized cells.
export class BoundsGrid {
  constructor(cellSize=8) {
    this.cellSize=cellSize;
    this.cells=new Map();
    this.large=new Set();
    this.entries=new Map();
  }
  cellRange(bounds) {
    return [Math.floor(bounds.minX/this.cellSize),Math.floor(bounds.maxX/this.cellSize),
      Math.floor(bounds.minY/this.cellSize),Math.floor(bounds.maxY/this.cellSize)];
  }
  update(id,bounds) {
    this.remove(id);
    const [left,right,bottom,top]=this.cellRange(bounds);
    const keys=[];
    this.entries.set(id,{bounds,keys});
    if ((right-left+1)*(top-bottom+1)>256) {
      this.large.add(id);
      return;
    }
    for(let x=left;x<=right;x++) for(let y=bottom;y<=top;y++) {
      const key=x+':'+y;
      let bucket=this.cells.get(key);
      if(!bucket)this.cells.set(key,bucket=new Set());
      bucket.add(id);
      keys.push(key);
    }
  }
  remove(id) {
    const entry=this.entries.get(id);
    if(!entry)return;
    this.large.delete(id);
    for(const key of entry.keys) {
      const bucket=this.cells.get(key);
      bucket.delete(id);
      if(!bucket.size)this.cells.delete(key);
    }
    this.entries.delete(id);
  }
  query(bounds) {
    const [left,right,bottom,top]=this.cellRange(bounds);
    if((right-left+1)*(top-bottom+1)>256){
      const result=[];
      for(const [id,entry] of this.entries)if(intersects(bounds,entry.bounds))result.push(id);
      return result;
    }
    const candidates=new Set(this.large);
    for(let x=left;x<=right;x++) for(let y=bottom;y<=top;y++) {
      const bucket=this.cells.get(x+':'+y);
      if(bucket)for(const id of bucket)candidates.add(id);
    }
    return [...candidates].filter(id=>intersects(bounds,this.entries.get(id).bounds));
  }
}
