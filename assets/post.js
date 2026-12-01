(() => {
 const slug=new URLSearchParams(location.search).get('slug'),post=(window.RABI_POSTS||[]).find(p=>p.slug===slug),target=document.getElementById('article');
 if(!post){document.title='Note not found · rabsrabi notes';target.innerHTML='<div class="not-found"><div class="eyebrow">404 · NOT FOUND</div><h1>That note is missing.</h1><p class="article-description">The page may have moved, or the address may be incorrect.</p><a class="btn primary" href="/">Back to all notes</a></div>';return;}
 document.title=post.title+' · rabsrabi notes';document.querySelector('meta[name="description"]').content=post.description;
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 target.innerHTML=`<a class="back-link" href="/#writing">&larr; ALL NOTES</a><header class="article-head"><div class="eyebrow">${escapeHtml(post.category||'Notes')}</div><h1>${escapeHtml(post.title)}</h1><p class="article-description">${escapeHtml(post.description)}</p><div class="article-meta"><time datetime="${escapeHtml(post.date)}">${new Date(post.date+'T00:00:00').toLocaleDateString('en',{month:'long',day:'numeric',year:'numeric'})}</time><span>${escapeHtml(post.read)}</span><span>Rabiul Islam</span></div>${(post.tags||[]).length?`<div class="article-tags">${post.tags.map(tag=>`<span class="tag plain">${escapeHtml(tag)}</span>`).join('')}</div>`:''}</header><div class="article-body">${post.body}</div><div class="article-footer"><a class="underlined-link" href="/#writing">← Explore more notes</a></div>`;
  const renderArticleMath = () => {
    if (!window.MathJax?.startup?.promise) return;
    window.MathJax.startup.promise
      .then(() => window.MathJax.typesetPromise([target]))
      .catch(error => console.error('MathJax article rendering failed:', error));
  };
  if (document.readyState === 'complete') renderArticleMath();
  else window.addEventListener('load', renderArticleMath, { once: true });
})();