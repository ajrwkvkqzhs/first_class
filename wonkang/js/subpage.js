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



/* Certificate lightbox, only mounted on pages with a certificate gallery. */
const certDialog = document.querySelector('#certificate-dialog');
if (certDialog) {
    const image = certDialog.querySelector('.detail-certificate-dialog__image');
    const caption = certDialog.querySelector('.detail-certificate-dialog__caption');
    const closeButton = certDialog.querySelector('.detail-certificate-dialog__close');
    let returnTo = null;
    document.querySelectorAll('[data-certificate]').forEach(button => {
        button.addEventListener('click', () => {
            const source = button.querySelector('img');
            if (!source) return;
            returnTo = button;
            image.src = source.currentSrc || source.src;
            image.alt = source.alt;
            caption.textContent = button.dataset.certificate;
            certDialog.showModal();
            closeButton.focus();
        });
    });
    closeButton.addEventListener('click', () => certDialog.close());
    certDialog.addEventListener('click', event => {
        if (event.target === certDialog) certDialog.close();
    });
    certDialog.addEventListener('close', () => {
        image.removeAttribute('src');
        if (returnTo && returnTo.isConnected) returnTo.focus({preventScroll:true});
    });
}
/* On HTTPS the copy action copies exactly the address printed beside it. */
document.querySelectorAll('[data-copy-address]').forEach(button => {
    button.addEventListener('click', async () => {
        const feedback = button.parentElement.querySelector('[data-copy-feedback]');
        try {
            await navigator.clipboard.writeText(button.dataset.copyAddress);
            if (feedback) feedback.textContent = '주소가 복사되었습니다.';
        } catch {
            if (feedback) feedback.textContent = '주소를 선택하여 복사해 주세요.';
        }
    });
});
