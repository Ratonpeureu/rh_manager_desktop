import{r as n,j as p}from"./vendor-motion-DxY25RNW.js";import{L as i}from"./vendor-maps-Ci9oUznx.js";import"./vendor-charts-sw9Dzjcz.js";function l({lat:e,lng:r,onMapClick:u}){const a=n.useRef(null),o=n.useRef(null),s=n.useRef(null);return n.useEffect(()=>{if(!a.current||o.current)return;const t=i.map(a.current,{center:[e!=null?e:14.4974,r!=null?r:-14.4524],zoom:13,zoomControl:!0,scrollWheelZoom:!0});return i.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',subdomains:"abc",maxZoom:19}).addTo(t),t.on("click",c=>{u(c.latlng.lat,c.latlng.lng)}),o.current=t,()=>{t.remove(),o.current=null}},[]),n.useEffect(()=>{if(o.current&&(s.current&&(s.current.remove(),s.current=null),e!==null&&r!==null)){const t=i.marker([e,r],{icon:i.divIcon({className:"custom-marker",html:`
            <div style="
              width: 32px;
              height: 32px;
              background: linear-gradient(180deg, #FFE26B 0%, #F5C518 100%);
              border: 3px solid #B88800;
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              box-shadow: 0 2px 8px rgba(0,0,0,0.3);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <div style="
                width: 10px;
                height: 10px;
                background: white;
                border-radius: 50%;
                transform: rotate(45deg);
              "></div>
            </div>
          `,iconSize:[32,32],iconAnchor:[16,32]})}).addTo(o.current);t.bindPopup(`
          <div style="font-family: Inter, sans-serif; font-size: 12px;">
            <strong>Position sélectionnée</strong><br/>
            <span style="font-family: monospace;">${e.toFixed(6)}, ${r.toFixed(6)}</span>
          </div>
        `).openPopup(),s.current=t,o.current.panTo([e,r])}},[e,r]),p.jsx("div",{ref:a,className:"h-[300px] rounded-lg overflow-hidden border border-ink-200",style:{zIndex:0}})}export{l as default};
