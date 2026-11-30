// 페이지별 기능. 공통 GNB는 navigation.js에서 처리합니다.
'use strict';


// 기존 푸터의 안내 대화상자와 접근성 동작을 동일하게 유지합니다.
const detailDialog = document.querySelector('#detail-dialog');
const dialogTitle = document.querySelector('#dialog-title');
const dialogBody = document.querySelector('#dialog-body');
let lastTrigger = null;
const notices = {
    privacy: ['개인정보 취급방침', '개인정보 취급방침 원문은 원강금속에 문의해 주세요.'],
    email: ['이메일 무단수집거부', '현재 이 웹사이트에는 확인된 이메일 연락처를 게시하지 않습니다.']
};
function closeDetail() { if (detailDialog.open) detailDialog.close(); }
document.querySelector('.dialog-close').addEventListener('click', closeDetail);
detailDialog.addEventListener('click', (event) => {
    const rect = detailDialog.getBoundingClientRect();
    if (event.target === detailDialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closeDetail();
});
detailDialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({preventScroll: true});
});
document.querySelectorAll('[data-info]').forEach(button => {
    button.addEventListener('click', () => {
        const info = notices[button.dataset.info];
        if (!info) return;
        lastTrigger = button;
        dialogTitle.textContent = info[0];
        dialogBody.replaceChildren();
        const description = document.createElement('p');
        description.textContent = info[1];
        dialogBody.append(description);
        detailDialog.showModal();
        document.body.classList.add('dialog-open');
        document.querySelector('.dialog-close').focus();
    });
});



/* Category navigation: selected tab is separate from keyboard focus and hover. */
const productTabs = [...document.querySelectorAll('[data-product-tab]')];
const productPanels = new Map(productTabs.map(tab => [tab.dataset.productTab, document.getElementById('panel-' + tab.dataset.productTab)]));
const availableIds = new Set(productPanels.keys());

function activeTabId() {
    // Malformed percent-encoding in a pasted URL must not break the navigation script.
    let hash = '';
    try { hash = decodeURIComponent(window.location.hash.slice(1)); } catch { return 'all'; }
    return availableIds.has(hash) ? hash : 'all';
}
function showProduct(id, {updateHash = false, focus = false} = {}) {
    if (!availableIds.has(id)) id = 'all';
    for (const tab of productTabs) {
        const selected = tab.dataset.productTab === id;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        productPanels.get(tab.dataset.productTab).hidden = !selected;
        if (selected && focus) tab.focus({preventScroll:true});
    }
    if (updateHash) {
        const url = new URL(window.location.href);
        url.hash = id === 'all' ? '' : id;
        window.history.pushState(null, '', url);
    }
}
productTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => showProduct(tab.dataset.productTab,{updateHash:true}));
    tab.addEventListener('keydown', event => {
        let next = index;
        if (event.key === 'ArrowRight') next = (index + 1) % productTabs.length;
        else if (event.key === 'ArrowLeft') next = (index + productTabs.length - 1) % productTabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = productTabs.length - 1;
        else return;
        event.preventDefault();
        showProduct(productTabs[next].dataset.productTab,{updateHash:true,focus:true});
    });
});
// Product cards use normal HTML links to their full detail pages.
// Category tabs above remain the controls for switching the inline product panel.
document.querySelectorAll('.site-nav__submenu a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
        const id = link.hash.slice(1);
        if (!availableIds.has(id)) return;
        showProduct(id);
        document.getElementById('products-catalog').scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            block: 'start'
        });
    });
});
window.addEventListener('hashchange', () => showProduct(activeTabId()));
window.addEventListener('popstate', () => showProduct(activeTabId()));
showProduct(activeTabId());
