// 회사소개 서브페이지: 기존 main.js에서 헤더/GNB 로직만 분리해 재사용합니다.
// 메인 전용 카드·인증서·숫자 애니메이션은 이 페이지에서 실행하지 않습니다.
'use strict';
function initializeNavigation() {
    const header = document.querySelector('.site-header');
    const hero = document.querySelector('.detail-hero');
    const logo = header.querySelector('.site-logo');
    const navigation = header.querySelector('.site-nav');
    const groups = [...navigation.querySelectorAll('.site-nav__group')];
    const buttons = groups.map((group) => group.querySelector('.site-nav__expand'));
    const topLinks = groups.map((group) => group.querySelector('.site-nav__item'));
    const submenus = groups.map((group) => group.querySelector('.site-nav__submenu'));
    const toggle = header.querySelector('.menu-toggle');
    const compact = window.matchMedia('(max-width: 850px)');
    const narrow = window.matchMedia('(max-width: 600px)');
    let activeButton = topLinks[0];
    let suppressFocusOpen = false;
    let scrollReference = Math.max(0, window.scrollY);
    let scrollHidesHeader = false;
    let pointerNearHeader = false;

    function hasKeyboardFocusInside() {
        return header.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    }

    function updateHeaderVisibility() {
        const keepVisible =
            window.scrollY <= logo.offsetHeight ||
            pointerNearHeader ||
            header.classList.contains('mega-open') ||
            hasKeyboardFocusInside();
        header.classList.toggle('is-hidden', scrollHidesHeader && !keepVisible);
    }

    function updateHeaderAppearance() {
        // 다음 영역이 고정 헤더에 닿는 순간 밝은 배경으로 전환합니다.
        header.classList.toggle('is-scrolled', hero.getBoundingClientRect().bottom <= logo.offsetHeight);
    }

    function updateHeaderOnScroll() {
        // 화면 끝의 튕김과 작은 흔들림을 제외하고 8px 이동으로 방향을 판단합니다.
        const scrollTop = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - innerHeight));
        const distance = scrollTop - scrollReference;
        if (scrollTop <= logo.offsetHeight) {
            scrollHidesHeader = false;
            scrollReference = scrollTop;
        } else if (Math.abs(distance) >= 8) {
            scrollHidesHeader = distance > 0;
            scrollReference = scrollTop;
        }
        updateHeaderAppearance();
        updateHeaderVisibility();
    }

    function setGroupOpen(index, open) {
        groups[index].classList.toggle('is-expanded', open);
        buttons[index].setAttribute('aria-expanded', String(open));
        buttons[index].setAttribute('aria-label', topLinks[index].textContent.trim() + ' 하위 메뉴 ' + (open ? '접기' : '펼치기'));
        submenus[index].inert = !open;
    }

    function setMenuOpen(open) {
        header.classList.toggle('mega-open', open);
        groups.forEach((group, index) => setGroupOpen(index, open && !compact.matches));
        navigation.inert = compact.matches && !open;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? '전체 메뉴 접기' : '전체 메뉴 펼치기');
        updateHeaderVisibility();
    }

    // The category name is a real link. Only the separate disclosure button expands a category on mobile.
    groups.forEach((group, index) => {
        const button = buttons[index];
        const link = topLinks[index];

        button.addEventListener('click', () => {
            activeButton = button;
            if (!compact.matches) return;
            const nextOpen = button.getAttribute('aria-expanded') !== 'true';
            if (!header.classList.contains('mega-open')) setMenuOpen(true);
            setGroupOpen(index, nextOpen);
        });

        // Keyboard users can open the desktop megamenu from the top-level link.
        [link, button].forEach((control) => {
            control.addEventListener('keydown', (event) => {
                if (event.key !== 'ArrowDown') return;
                event.preventDefault();
                activeButton = control;
                if (!header.classList.contains('mega-open')) setMenuOpen(true);
                setGroupOpen(index, true);
                const first = submenus[index].querySelector('a');
                if (first) first.focus();
            });
        });

        group.addEventListener('focusin', (event) => {
            // Escape should return focus to the top-level link, never a hidden submenu item.
            activeButton = link;
            if (!compact.matches && !suppressFocusOpen && event.target.matches(':focus-visible')) {
                setMenuOpen(true);
            }
        });
    });

    navigation.addEventListener('mouseenter', () => {
        if (!compact.matches) setMenuOpen(true);
    });

    header.addEventListener('mouseleave', () => {
        if (!compact.matches && !hasKeyboardFocusInside()) setMenuOpen(false);
    });

    header.addEventListener('focusin', updateHeaderVisibility);
    header.addEventListener('focusout', (event) => {
        if (!header.contains(event.relatedTarget)) setMenuOpen(false);
    });

    document.addEventListener(
        'pointermove',
        (event) => {
            if (event.pointerType !== 'mouse') return;
            const nearHeader = event.clientY <= logo.offsetHeight + 16 || header.contains(event.target);
            if (nearHeader === pointerNearHeader) return;
            pointerNearHeader = nearHeader;
            updateHeaderVisibility();
        },
        { passive: true }
    );
    document.addEventListener('pointerout', (event) => {
        if (event.pointerType !== 'mouse' || event.relatedTarget !== null) return;
        pointerNearHeader = false;
        updateHeaderVisibility();
    });

    toggle.addEventListener('click', () => setMenuOpen(!header.classList.contains('mega-open')));
    logo.addEventListener('click', () => setMenuOpen(false));

    navigation.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            setMenuOpen(false);
            const target = link.hash && link.pathname === window.location.pathname ? document.getElementById(link.hash.slice(1)) : null;
            if (target) {
                target.setAttribute('tabindex', '-1');
                target.focus({ preventScroll: true });
            }
        });
    });

    document.addEventListener('click', (event) => {
        if (!header.contains(event.target)) setMenuOpen(false);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !header.classList.contains('mega-open')) return;
        suppressFocusOpen = true;
        setMenuOpen(false);
        (compact.matches ? toggle : activeButton).focus();
        window.requestAnimationFrame(() => { suppressFocusOpen = false; });
    });

    compact.addEventListener('change', () => setMenuOpen(false));
    narrow.addEventListener('change', () => setMenuOpen(false));
    window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });
    const headerAppearanceObserver = new ResizeObserver(() => {
        updateHeaderAppearance();
        updateHeaderVisibility();
    });
    headerAppearanceObserver.observe(hero);
    headerAppearanceObserver.observe(logo);
    updateHeaderAppearance();
    setMenuOpen(false);
    // No-JS fallback stays available until the complete GNB initializer succeeds.
    header.classList.add('nav-ready');
}

initializeNavigation();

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
    // Image clicks toggle only the zoom; they never close the detail dialog.
    const viewport = document.createElement('div');
    viewport.className = 'detail-certificate-dialog__viewport';
    const zoomButton = document.createElement('button');
    zoomButton.type = 'button';
    zoomButton.className = 'detail-certificate-dialog__zoom';
    zoomButton.setAttribute('aria-label', '인증서 이미지 확대');
    zoomButton.setAttribute('aria-pressed', 'false');
    image.before(viewport);
    viewport.append(zoomButton);
    zoomButton.append(image);

    function resetZoom() {
        certDialog.classList.remove('is-zoomed');
        certDialog.style.removeProperty('--certificate-dialog-width');
        certDialog.style.removeProperty('--certificate-zoom-width');
        zoomButton.setAttribute('aria-pressed', 'false');
        zoomButton.setAttribute('aria-label', '인증서 이미지 확대');
        viewport.scrollTo(0, 0);
    }

    zoomButton.addEventListener('click', (event) => {
        if (certDialog.classList.contains('is-zoomed')) {
            resetZoom();
            return;
        }
        if (!image.complete || !image.naturalWidth) return;
        const before = image.getBoundingClientRect();
        if (!before.width || !before.height) return;

        // Keep the selected point as the focus of the enlarged image.
        // Keyboard activation has no pointer coordinate, so use the center.
        const clamp = (value) => Math.max(0, Math.min(1, value));
        const x = event.detail === 0 ? 0.5 : clamp((event.clientX - before.left) / before.width);
        const y = event.detail === 0 ? 0.5 : clamp((event.clientY - before.top) / before.height);

        certDialog.style.setProperty('--certificate-dialog-width', certDialog.getBoundingClientRect().width + 'px');
        certDialog.style.setProperty('--certificate-zoom-width', before.width * 2 + 'px');
        certDialog.classList.add('is-zoomed');
        zoomButton.setAttribute('aria-pressed', 'true');
        zoomButton.setAttribute('aria-label', '인증서 이미지 확대 취소');

        const after = image.getBoundingClientRect();
        const view = viewport.getBoundingClientRect();
        viewport.scrollTo({
            left: viewport.scrollLeft + after.left - view.left - viewport.clientLeft
                + x * after.width - viewport.clientWidth / 2,
            top: viewport.scrollTop + after.top - view.top - viewport.clientTop
                + y * after.height - viewport.clientHeight / 2,
            behavior: 'instant'
        });
    });
    closeButton.addEventListener('click', () => certDialog.close());
    certDialog.addEventListener('click', event => {
        if (event.target === certDialog) certDialog.close();
    });
    certDialog.addEventListener('close', () => {
        resetZoom();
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
