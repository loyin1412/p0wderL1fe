(function(){
  "use strict";
  var script=document.currentScript;
  var root=(script&&script.getAttribute("data-site-root"))||"../";
  var file=location.protocol==="file:";
  var items=[
    {key:"map",label:"总舆图",path:"p0wder/"},
    {key:"war",label:"战事地图",path:"p0wder/warfare/"},
    {key:"records",label:"战事史料",path:"p0wder/warfare/records/"},
    {key:"chronicle",label:"气候志",path:"p0wder/climate/#chronicle"},
    {key:"life",label:"诸生",path:"l1fe/"}
  ];
  function href(item){
    var parts=item.path.split("#");
    var path=root+parts[0];
    if(file&&path.charAt(path.length-1)==="/")path+="index.html";
    return path+(parts[1]?"#"+parts[1]:"");
  }
  function currentKey(){
    var explicit=document.body.getAttribute("data-nav");
    /* 气候志里的章节都在同一页，顶栏只保留「气候志」一项 */
    if(explicit==="climate")return "chronicle";
    return explicit||"";
  }
  function render(){
    if(document.querySelector(".site-nav"))return;
    document.body.classList.add("has-site-nav");
    var nav=document.createElement("nav");
    nav.className="site-nav";
    nav.setAttribute("aria-label","全站主导航");
    var brand=document.createElement("a");
    brand.className="site-nav__brand";
    brand.href=root+(file?"index.html":"");
    if(!file&&brand.href.slice(-1)!=="/")brand.href+="/";
    brand.innerHTML="烽火诸生<small>兵事与气候志</small>";
    nav.appendChild(brand);
    var links=document.createElement("div");
    links.className="site-nav__links";
    items.forEach(function(item){
      var a=document.createElement("a");
      a.href=href(item);
      a.setAttribute("data-nav-link",item.key);
      if(item.code)a.className="site-nav__code";
      a.textContent=item.label;
      links.appendChild(a);
    });
    nav.appendChild(links);
    document.body.insertBefore(nav,document.body.firstChild);
    sync();
  }
  function sync(){
    var key=currentKey();
    document.querySelectorAll("[data-nav-link]").forEach(function(a){
      var on=a.getAttribute("data-nav-link")===key;
      if(on)a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    var active=document.querySelector(".site-nav__links [aria-current='page']");
    if(active&&active.scrollIntoView){
      /* 只在窄屏把当前项带入横向可视区，不滚动整个页面。 */
      var box=active.parentElement;
      if(box.scrollWidth>box.clientWidth){
        var left=active.offsetLeft-box.offsetLeft-(box.clientWidth-active.offsetWidth)/2;
        box.scrollLeft=Math.max(0,left);
      }
    }
  }
  window.addEventListener("hashchange",sync);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});
  else render();
})();
