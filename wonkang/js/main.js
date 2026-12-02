// 원강금속 메인: 기존 Swiper와 숫자 릴을 유지하고 실제 콘텐츠로 연결합니다.
'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const supportsObservation = 'IntersectionObserver' in window;
const heroPaginationItems = [
    { image: 'img/figma/hero-thumb-casting-small.jpg', title: '금속의 가치를 만드는 정밀 주조 기술' },
    { image: 'img/figma/hero-thumb-quality-scene-small.jpg', title: '첨단 기술로 완성하는 정밀 품질 관리' },
    { image: 'img/figma/hero-thumb-solution-scene-small.jpg', title: '산업의 미래를 연결하는 주조 솔루션' },
];

const heroTitle = document.querySelector('.hero-title');
function syncHeroTitle(swiper) {
    const item = heroPaginationItems[swiper.realIndex ?? 0];
    if (!item || !heroTitle || heroTitle.textContent === item.title) return;
    heroTitle.textContent = item.title;
    if (reducedMotion || typeof heroTitle.animate !== 'function') return;
    heroTitle.getAnimations().forEach(animation => animation.cancel());
    heroTitle.animate(
        [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 360, easing: 'ease-out' }
    );
}

if (typeof Swiper !== 'undefined') {
    new Swiper('.hero-sec > .swiper', {
        direction: 'horizontal',
        loop: true,
        speed: reducedMotion ? 0 : 500,
        keyboard: { enabled: true, onlyInViewport: true },
        a11y: {
            enabled: true,
            prevSlideMessage: '이전 슬라이드',
            nextSlideMessage: '다음 슬라이드',
            paginationBulletMessage: '{{index}}번 슬라이드로 이동',
            slideLabelMessage: '전체 {{slidesLength}}개 중 {{index}}번 슬라이드',
        },
        pagination: {
            el: '.hero-sec .swiper-pagination',
            clickable: true,
            renderBullet(index, className) {
                const item = heroPaginationItems[index];
                return (
                    '<button class="' +
                    className +
                    '" type="button" aria-label="' +
                    item.title +
                    ' 슬라이드로 이동">' +
                    '<img class="hero-thumb" src="' +
                    item.image +
                    '" alt="" width="100" height="55" decoding="async">' +
                    '<span class="hero-thumb-title">' +
                    item.title +
                    '</span>' +
                    '<span class="hero-pagination-index">' +
                    String(index + 1).padStart(2, '0') +
                    '</span></button>'
                );
            },
        },
        scrollbar: { el: '.hero-sec .swiper-scrollbar', draggable: true, snapOnRelease: true, hide: false },
        on: {
            init: syncHeroTitle,
            slideChange: syncHeroTitle,
        },
    });
}

// 좁은 화면에서 설명이 여러 줄로 늘어나도 제목과 하단 컨트롤이 겹치지 않습니다.
const heroSection = document.querySelector('.hero-sec');
const heroControls = heroSection.querySelector('.swiper-controls');
function updateHeroControlsHeight() {
    heroSection.style.setProperty('--hero-controls-height', heroControls.getBoundingClientRect().height + 'px');
}
updateHeroControlsHeight();
new ResizeObserver(updateHeroControlsHeight).observe(heroControls);

// 각 사업의 원래 배경색과 텍스트 색상을 유지하고
// 이전/다음 글자와 사진을 중첩하면서 배경색을 연속적으로 교차시킵니다.
const cardStack = document.querySelector('.card-stack');
const cardDeck = cardStack.querySelector('.card-stack__deck');
const steelCards = [...cardDeck.querySelectorAll('.steel-service')];
const sequenceMotion = window.matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 601px) and (min-width: 601px), (prefers-reduced-motion: no-preference) and (min-height: 850px) and (max-width: 600px)');
let cardFramePending = false;

function updateCardSequence() {
    cardFramePending = false;
    const enhanced = sequenceMotion.matches;
    cardStack.classList.toggle('is-enhanced', enhanced);
    let activeIndex = 0;

    if (enhanced) {
        const sectionTop = cardStack.getBoundingClientRect().top + window.scrollY;
        const step = Math.max(1, (cardStack.offsetHeight - cardDeck.offsetHeight) / Math.max(1, steelCards.length - 1));
        const phase = Math.max(0, Math.min(steelCards.length - 1, (window.scrollY - sectionTop) / step));
        const base = Math.floor(phase);
        const portion = phase - base;
        // 앞부분은 장면을 유지합니다. 가운데 구간에서는 두 장면을 함께 표시합니다.
        const t = Math.max(0, Math.min(1, (portion - 0.18) / 0.64));
        const blend = t * t * (3 - 2 * t);
        activeIndex = Math.min(steelCards.length - 1, base + (blend >= 0.5 ? 1 : 0));

        steelCards.forEach((card, index) => {
            const outgoing = index === base;
            const incoming = index === base + 1 && blend > 0;
            const visible = outgoing || incoming;
            const strength = outgoing ? (index === steelCards.length - 1 ? 1 : 1 - blend) : incoming ? blend : 0;
            const distance = outgoing ? -blend : 1 - blend;
            const backgroundOpacity = outgoing ? 1 : incoming ? blend : 0;
            // 전환할 때 기존 내용은 조금 상승하고, 다음 내용은 아래에서 겹쳐 올라옵니다.
            card.style.setProperty('--sequence-background-opacity', backgroundOpacity.toFixed(4));
            card.style.setProperty('--sequence-text-opacity', strength.toFixed(4));
            card.style.setProperty('--sequence-image-opacity', strength.toFixed(4));
            card.style.setProperty('--sequence-text-y', (distance * 62).toFixed(1) + 'px');
            card.classList.toggle('is-visible', visible);
            card.inert = index !== activeIndex;
            card.setAttribute('aria-hidden', String(index !== activeIndex));
        });
    } else {
        steelCards.forEach((card, index) => {
            card.classList.remove('is-visible');
            for (const name of [
                '--sequence-background-opacity',
                '--sequence-text-opacity',
                '--sequence-image-opacity',
                '--sequence-text-y',
            ]) card.style.removeProperty(name);
            card.inert = false;
            card.removeAttribute('aria-hidden');
        });
    }
}

function requestCardSequenceUpdate() {
    if (cardFramePending) return;
    cardFramePending = true;
    window.requestAnimationFrame(updateCardSequence);
}

window.addEventListener('scroll', requestCardSequenceUpdate, { passive: true });
window.addEventListener('resize', requestCardSequenceUpdate, { passive: true });
sequenceMotion.addEventListener('change', requestCardSequenceUpdate);
updateCardSequence();

// 사용자 요청: 같은 간격의 좌우 사진이 뷰포트에 들어올 때 아래에서 위로 등장합니다.
// JS가 없거나 모션 감소를 선택한 경우에는 원래 콘텐츠를 그대로 보여 줍니다.
if (supportsObservation && !reducedMotion) {
    const processTargets = document.querySelectorAll('.process-gallery > h2, .process-item');
    const processObserver = new IntersectionObserver(
        (entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-revealed');
                observer.unobserve(entry.target);
            });
        },
        { rootMargin: '0px 0px -10% 0px', threshold: 0 }
    );
    processTargets.forEach((target) => {
        target.classList.add('scroll-reveal');
        processObserver.observe(target);
    });
}

// 주 메뉴와 그 아래 목록을 하나의 그룹으로 제어합니다.
function initializeNavigation() {
    const header = document.querySelector('.site-header');
    const hero = document.querySelector('.hero-sec');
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
            const target = document.getElementById(link.hash.slice(1));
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

// 브라우저 기본 dialog: 포커스 제한, Escape, 배경 클릭, 닫은 뒤 포커스 복귀.
const detailDialog = document.querySelector('#detail-dialog');
const dialogTitle = document.querySelector('#dialog-title');
const dialogBody = document.querySelector('#dialog-body');
let dialogTrigger = null;

function showDetail(title, content, trigger, certificate = false) {
    dialogTrigger = trigger;
    dialogTitle.textContent = title;
    dialogBody.replaceChildren(...content);
    detailDialog.classList.toggle('detail-dialog--certificate', certificate);
    detailDialog.showModal();
    detailDialog.scrollTop = 0;
    document.body.classList.add('dialog-open');
    detailDialog.querySelector('.dialog-close').focus();
}

function paragraph(text) {
    const element = document.createElement('p');
    element.textContent = text;
    return element;
}

function contactLinks() {
    const links = document.createElement('div');
    links.className = 'dialog-contact';
    // 확인되지 않은 이메일을 임의로 문의처에 사용하지 않습니다.
    const phone = document.createElement('a');
    phone.href = 'tel:0328111653';
    phone.textContent = '영업소 전화 연결';
    links.append(phone);
    return links;
}

document.querySelector('.dialog-close').addEventListener('click', () => detailDialog.close());
detailDialog.addEventListener('click', (event) => {
    const rect = detailDialog.getBoundingClientRect();
    if (
        event.target === detailDialog &&
        (event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom)
    )
        detailDialog.close();
});
detailDialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    detailDialog.classList.remove('is-certificate-zoomed');
    detailDialog.style.removeProperty('--certificate-dialog-width');
    if (dialogTrigger && document.contains(dialogTrigger)) dialogTrigger.focus({ preventScroll: true });
});

const information = {
    catalog: [
        '카탈로그 요청',
        '카탈로그 파일은 현재 제공되지 않았습니다. 필요한 제품명을 적어 원강금속 영업소에 요청해 주세요.',
    ],
    privacy: ['개인정보 취급방침', '개인정보 취급방침 원문은 원강금속에 문의해 주세요.'],
    email: ['이메일 무단수집거부', '현재 이 웹사이트에는 확인된 이메일 연락처를 게시하지 않습니다.'],
};
document.querySelectorAll('[data-info]').forEach((button) => {
    button.addEventListener('click', () => {
        const [title, description] = information[button.dataset.info];
        showDetail(title, [paragraph(description), contactLinks()], button);
    });
});

// 인증서: 데스크톱에서는 마우스 호버만으로 펼치고, 클릭하면 확대합니다.
// 실제 키보드 포커스는 마우스 이동으로 변경하지 않습니다.
// 클릭·터치·키보드 실행은 한 번에 확대합니다.
const certificateList = document.querySelector('.certificate-list');
const certificates = [...certificateList.querySelectorAll('.certificate-card')];
const certificateMobile = window.matchMedia('(max-width: 600px)');

function selectCertificate(card, scroll = true) {
    certificates.forEach((item) => {
        item.classList.toggle('is-active', item === card);
        item.setAttribute('aria-pressed', String(item === card));
    });
    // 동일한 grid-template-columns에서 11개 열을 함께 보간하여
    // 이동 도중에도 전체 가로폭이 줄거나 한쪽에 빈 공간이 생기지 않습니다.
    certificateList.style.gridTemplateColumns = certificates
        .map((item) => item === card ? 'minmax(0, 4.180602fr)' : 'minmax(0, 1fr)')
        .join(' ');
    if (scroll && certificateMobile.matches) {
        certificateList.scrollTo({
            left: card.offsetLeft - certificateList.offsetLeft - (certificateList.clientWidth - card.clientWidth) / 2,
            behavior: reducedMotion ? 'instant' : 'smooth',
        });
    }
}

// 모바일에서는 처음 보이는 인증서와 선택 상태를 일치시킵니다.
const initialCertificate = certificateMobile.matches
    ? certificates[0]
    : certificates.find(card => card.classList.contains('is-active')) || certificates[0];
selectCertificate(initialCertificate, false);
new ResizeObserver(() => {
    if (!certificateMobile.matches) return;
    const active = certificates.find(card => card.classList.contains('is-active'));
    certificateList.scrollTo({
        left: active.offsetLeft - certificateList.offsetLeft - (certificateList.clientWidth - active.clientWidth) / 2,
        behavior: 'instant',
    });
}).observe(certificateList);

// 호버 대상이 확대되는 동안 카드의 경계가 이동할 수 있습니다.
// 커서가 거의 움직이지 않았는데 다른 카드로 전환되는 현상을 방지합니다.
let certificateHoverX = null;
certificateList.addEventListener('pointermove', (event) => {
    if (certificateMobile.matches || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
    const hovered = event.target.closest('.certificate-card');
    if (!hovered || hovered.parentElement !== certificateList || hovered.classList.contains('is-active')) return;
    // 마지막 선택 이후 18px 이상 의도적으로 움직인 경우에만 다시 선택합니다.
    if (certificateHoverX !== null && Math.abs(event.clientX - certificateHoverX) < 18) return;
    selectCertificate(hovered, false);
    certificateHoverX = event.clientX;
}, { passive: true });
certificateList.addEventListener('pointerleave', () => {
    certificateHoverX = null;
});

certificates.forEach((card, index) => {
    card.addEventListener('click', () => {
        selectCertificate(card, false);
        const source = card.querySelector('img');
        const image = new Image();
        image.alt = source.alt;
        image.src = source.currentSrc || source.src;
        image.loading = 'eager';

        // Fit the full document first. Zoom only the image, never the page or dialog.
        const viewport = document.createElement('div');
        viewport.className = 'certificate-dialog__viewport';
        const zoom = document.createElement('button');
        zoom.type = 'button';
        zoom.className = 'certificate-dialog__zoom';
        zoom.setAttribute('aria-label', '인증서 이미지 확대');
        zoom.setAttribute('aria-pressed', 'false');
        zoom.append(image);
        viewport.append(zoom);
        showDetail(image.alt, [viewport], card, true);

        function resetZoom() {
            detailDialog.classList.remove('is-certificate-zoomed');
            detailDialog.style.removeProperty('--certificate-dialog-width');
            zoom.style.removeProperty('--certificate-zoom-width');
            zoom.setAttribute('aria-pressed', 'false');
            zoom.setAttribute('aria-label', '인증서 이미지 확대');
            viewport.scrollTo(0, 0);
        }

        zoom.addEventListener('click', (event) => {
            if (detailDialog.classList.contains('is-certificate-zoomed')) {
                resetZoom();
                return;
            }
            if (!image.complete || !image.naturalWidth) return;
            const before = image.getBoundingClientRect();
            if (!before.width || !before.height) return;
            const clamp = value => Math.max(0, Math.min(1, value));
            const x = event.detail === 0 ? .5 : clamp((event.clientX - before.left) / before.width);
            const y = event.detail === 0 ? .5 : clamp((event.clientY - before.top) / before.height);
            detailDialog.style.setProperty('--certificate-dialog-width', detailDialog.getBoundingClientRect().width + 'px');
            zoom.style.setProperty('--certificate-zoom-width', before.width * 2 + 'px');
            detailDialog.classList.add('is-certificate-zoomed');
            zoom.setAttribute('aria-pressed', 'true');
            zoom.setAttribute('aria-label', '인증서 이미지 확대 취소');
            const after = image.getBoundingClientRect();
            const view = viewport.getBoundingClientRect();
            viewport.scrollTo({
                left: viewport.scrollLeft + after.left - view.left + x * after.width - viewport.clientWidth / 2,
                top: viewport.scrollTop + after.top - view.top + y * after.height - viewport.clientHeight / 2,
                behavior: 'instant',
            });
        });
    });
    card.addEventListener('keydown', (event) => {
        let next;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % certificates.length;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
            next = (index + certificates.length - 1) % certificates.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = certificates.length - 1;
        if (next === undefined) return;
        event.preventDefault();
        selectCertificate(certificates[next]);
        certificates[next].focus({ preventScroll: true });
    });
});

// 실적 숫자: 섹션에 진입하면 위로 드러나고 각 자리 숫자가
// 0~9를 여러 번 지나간 뒤 Figma에 표시된 최종 값에 정지합니다.
const achievements = document.querySelector('.company-achievements');

function buildNumberReels() {
    const tracks = [];
    const values = achievements.querySelectorAll('.stat-value');

    values.forEach((value, groupIndex) => {
        const finalText = value.dataset.value || value.textContent.trim();
        const visual = document.createElement('span');

        visual.className = 'stat-roller';
        visual.setAttribute('aria-hidden', 'true');

        // 값의 의미를 보존하고 음성 안내에서 변화하는 자릿수를 반복 낭독하지 않도록 합니다.
        value.textContent = '';

        // 실제 값은 스크린리더 전용 텍스트에 유지하고 숫자 릴은 장식으로 처리합니다.
        const accessibleValue = document.createElement('span');
        accessibleValue.className = 'sr-only';
        accessibleValue.textContent = finalText;
        value.appendChild(accessibleValue);

        let digitIndex = 0;

        for (const char of finalText) {
            if (!/[0-9]/.test(char)) {
                const staticChar = document.createElement('span');
                staticChar.className = 'stat-static';
                staticChar.textContent = char;
                visual.appendChild(staticChar);
                continue;
            }

            const viewport = document.createElement('span');
            const strip = document.createElement('span');

            viewport.className = 'stat-digit';
            strip.className = 'stat-digit__strip';

            // 여러 바퀴를 회전시킨 다음 정확한 숫자로 멈춥니다.
            const turns = 3 + ((digitIndex + groupIndex) % 2);
            const finalIndex = turns * 10 + Number(char);

            for (let i = 0; i <= finalIndex; i++) {
                const step = document.createElement('span');
                step.className = 'stat-digit__step';
                step.textContent = String(i % 10);
                strip.appendChild(step);
            }

            viewport.appendChild(strip);
            visual.appendChild(viewport);
            tracks.push({
                strip,
                finalIndex,
                delay: groupIndex * 190 + digitIndex * 95,
                duration: 1500 + (digitIndex % 3) * 210,
            });

            digitIndex++;
        }

        value.appendChild(visual);
    });

    return tracks;
}

if (achievements && supportsObservation && !reducedMotion) {
    achievements.classList.add('achievements--animated');

    const achievementsObserver = new IntersectionObserver(
        (entries, observer) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            observer.unobserve(achievements);

            const tracks = buildNumberReels();

            // 시작 위치를 브라우저가 먼저 계산하도록 두 프레임에 나누어 적용합니다.
            window.requestAnimationFrame(() => {
                achievements.classList.add('achievements--visible');

                window.requestAnimationFrame(() => {
                    tracks.forEach(({ strip, finalIndex, delay, duration }) => {
                        strip.style.transition =
                            'transform ' + duration + 'ms cubic-bezier(.12,.72,.13,1) ' + delay + 'ms';
                        strip.style.transform = 'translate3d(0, -' + finalIndex + 'em, 0)';
                    });
                });
            });
        },
        { threshold: 0.25 }
    );

    achievementsObserver.observe(achievements);
}

/* 스크롤 위치에 따라 숫자 화면 위로 제품 화면을 교차 합성합니다.
   별도 wheel 차단, 스크롤 강제 이동, 타이머 재생을 사용하지 않습니다. */
function initializeSceneDissolve() {
    const stats = document.querySelector('#achievements');
    const statsFrame = stats?.querySelector('.company-achievements__frame');
    const products = document.querySelector('#products');
    if (!stats || !statsFrame || !products) return;
    const media = matchMedia('(min-width: 1101px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)');
    let scheduled = false;

    function render() {
        scheduled = false;
        if (!media.matches) return;
        const productTop = products.getBoundingClientRect().top;
        const overlapDistance = stats.getBoundingClientRect().bottom - statsFrame.offsetHeight - productTop;
        const progress = Math.max(0, Math.min(1, -productTop / Math.max(1, overlapDistance)));
        const blend = progress * progress * (3 - 2 * progress);
        products.style.setProperty('--cta-blend', blend.toFixed(4));
        products.classList.toggle('is-dissolving', progress < 0.98);
    }

    function schedule() {
        if (!media.matches || scheduled) return;
        scheduled = true;
        requestAnimationFrame(render);
    }

    function syncMedia() {
        document.body.classList.toggle('has-scene-dissolve', media.matches);
        if (media.matches) render();
        else {
            products.style.removeProperty('--cta-blend');
            products.classList.remove('is-dissolving');
        }
    }

    media.addEventListener('change', syncMedia);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('pageshow', schedule);
    syncMedia();
}
initializeSceneDissolve();


/* Normalize internal CTA arrows without changing link destinations. */
(() => {
    const selector = '.hero-solution-link, .certifications__link, .detail-link, .about-text-link, .about-contact__primary, .products-card__link, .products-detail__cta, .products-contact__link, .customer-primary, .customer-secondary';
    const makeArrow = () => {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'wk-button-arrow');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.5');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', 'M4 12h15m-6-6 6 6-6 6');
        svg.append(path);
        return svg;
    };
    document.querySelectorAll(selector).forEach(control => {
        if (control.querySelector('.wk-button-arrow')) return;
        if (control instanceof HTMLAnchorElement && (control.origin !== location.origin || control.target === '_blank' || control.hasAttribute('download'))) return;
        if (control.id === 'print-catalog') return;
        const area = control.querySelector('.products-card__action') || control;
        const marker = Array.from(area.children).find(el => /^[→↗]$/.test(el.textContent.trim()));
        if (marker) {
            marker.replaceWith(makeArrow());
            return;
        }
        const tail = Array.from(area.childNodes).reverse().find(node => node.nodeType === Node.TEXT_NODE && /[→↗]\s*$/.test(node.textContent));
        if (tail) {
            tail.textContent = tail.textContent.replace(/[→↗]\s*$/, '').trimEnd() + ' ';
            area.append(makeArrow());
        } else if (control.matches('.hero-solution-link')) {
            area.append(makeArrow());
        }
    });
})();
