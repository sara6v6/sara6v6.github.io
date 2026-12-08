import { compare } from './core.mjs';

export const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function choiceSpace(receipt) {
  const request = JSON.parse(receipt.requestUTF8);
  return request.response_format.json_schema.schema.properties.code.enum.filter(code => code !== 'NONE');
}

export function overlapPair(left, right, space) {
  if (left == null || right == null) return null;
  const eligible = codes => space ? codes.filter(c => space.includes(c)) : codes;
  const a = eligible(left), b = eligible(right), comparison = compare(a,b);
  return { ...comparison, left:a, right:b, excluded:[...new Set([...left,...right].filter(c => space && !space.includes(c)))],
    numerator:comparison.intersection.length, denominator:new Set([...a,...b]).size };
}

export function pairedReadings(record, candidate, space) {
  const sets = [record.initial.codes, candidate ? (candidate.code === 'NONE' ? [] : [candidate.code]) : null, record.final?.codes ?? null];
  return [[0,1],[0,2],[1,2]].map(([i,j]) => ({ full:overlapPair(sets[i],sets[j]), shared:overlapPair(sets[i],sets[j],space) }));
}

export function readingExhibit(record, candidate, space, book, zh, source, displaySpace = 'both') {
  const t=(a,b)=>zh?b:a, e=escapeText;
  const labels=[t('Initial reading','人工初判'),t('Recorded model','模型实录'),t('Reviewed reading','人工终判')];
  const names=codes=>(codes||[]).map(id=>book.codes.find(c=>c.id===id)?.name[zh?1:0]||id).join(' + ');
  const output=(codes,quote,reason,i)=>'<article><small>'+labels[i]+'</small><p class="code-meaning">'+e(names(codes))+'</p><h3>'+e(codes?.join(' + ') || '∅')+'</h3><blockquote>'+e(quote)+'</blockquote><p>'+e(reason)+'</p></article>';
  const cell=x=>!x?'—':x.denominator ? x.numerator+' / '+x.denominator : t('— (empty union)','—（空并集）');
  const excluded=book.codes.map(c=>c.id).filter(c=>!space.includes(c));
  return '<div class="reading-exhibit" data-space-view="'+e(displaySpace)+'"><p class="source-line">'+e(source)+' · '+e(record.segment)+' · '+e(record.book)+' · n = 1</p><div class="reading-triptych">'+
    output(record.initial.codes,record.initial.span.quote,record.initial.memo,0)+(candidate?output(candidate.code==='NONE'?[]:[candidate.code],candidate.quote,candidate.rationale,1):'<p>—</p>')+
    (record.final?output(record.final.codes,record.final.span.quote,record.final.memo,2):'')+'</div><table><caption>'+t('Shared labels / distinct labels in either reading','共有标签数 / 两次判读的不同标签总数')+'</caption><thead><tr><th>'+t('Comparison','比较')+'</th><th>'+t('Full space','完整空间')+'</th><th>'+t('Shared space','共同空间')+'</th></tr></thead><tbody>'+
    pairedReadings(record,candidate,space).map((p,i)=>'<tr><th scope="row">'+[labels[0]+' ↔ '+labels[1],labels[0]+' ↔ '+labels[2],labels[1]+' ↔ '+labels[2]][i]+'</th><td>'+cell(p.full)+'</td><td>'+cell(p.shared)+'</td></tr>').join('')+
    '</tbody></table><p>'+t('Human readers can select multiple codes. The model selected one of six, or abstained. The shared-space column excludes','人工可多选，模型在六项中单选或弃选。共同空间列排除')+' '+e(excluded.join(', '))+'. '+t('Empty versus empty counts as an exact set match; its Jaccard value is undefined.','两组均为空时集合完全相同，Jaccard 值无定义。')+'</p><p>'+e(record.mode)+' · '+t('Earlier model reveal in this workspace','本工作区先前揭示模型')+' '+(record.previouslyExposed?t('recorded','有记录'):t('none recorded','未记录'))+' · '+t('Decision','复核决定')+' '+e(record.final?.decision || '—')+'</p></div>';
}
