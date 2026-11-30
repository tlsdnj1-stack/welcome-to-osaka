// DOM 전용 간판을 실제 3D 판의 투영 사각형에 맞춰. 캔버스에는 글자를 그리지 않아.
export function projectedSignMatrix(points,width,height){
 if(points.length!==4||!points.every(p=>p.length===2&&p.every(Number.isFinite))||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const [a,b,c,d]=points,dx1=b[0]-c[0],dx2=d[0]-c[0],dy1=b[1]-c[1],dy2=d[1]-c[1],sx=a[0]-b[0]+c[0]-d[0],sy=a[1]-b[1]+c[1]-d[1],det=dx1*dy2-dx2*dy1;
 if(Math.abs(det)<1e-8)return null;
 const g=(sx*dy2-dx2*sy)/det,h=(dx1*sy-sx*dy1)/det;
 return [(b[0]-a[0]+g*b[0])/width,(b[1]-a[1]+g*b[1])/width,0,g/width,(d[0]-a[0]+h*d[0])/height,(d[1]-a[1]+h*d[1])/height,0,h/height,0,0,1,0,a[0],a[1],0,1];
}
