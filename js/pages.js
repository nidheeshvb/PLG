(()=>{document.getElementById("count").textContent=document.querySelectorAll(".page").length;var n=new IntersectionObserver(e=>e.forEach(t=>{t.isIntersecting&&(t.target.classList.add("in"),n.unobserve(t.target))}),{threshold:.12});document.querySelectorAll(".rv").forEach(e=>n.observe(e));})();
//# sourceMappingURL=pages.js.map
