const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* Chữ trong các demo, chọn theo lang của trang. Sửa bản tiếng Việt thì sửa cả bản tiếng Anh. */
const words = {
  vi: {
    cases: {
      recommend: {
        title: 'Tìm laptop trong ngân sách 20 triệu',
        trace: [
          ['Phân loại yêu cầu', 'Nhận diện nhu cầu tư vấn và ngân sách 20 triệu.'],
          ['Truy xuất dữ liệu', 'Tìm sản phẩm phù hợp trong danh mục đã lập chỉ mục.'],
          ['Tổng hợp phản hồi', 'Đưa thông tin sản phẩm tìm được vào ngữ cảnh cho Gemini.']
        ],
        outcome: 'Kết quả mẫu: gợi ý các lựa chọn phù hợp và giải thích điểm nổi bật.'
      },
      compare: {
        title: 'So sánh cấu hình hai sản phẩm',
        trace: [
          ['Phân loại yêu cầu', 'Nhận diện ý định so sánh.'],
          ['Đọc dữ liệu danh mục', 'Lấy cấu hình RAM, ROM và giá của từng sản phẩm.'],
          ['Trình bày dữ liệu', 'Đặt các thông số cạnh nhau để người mua dễ đối chiếu.']
        ],
        outcome: 'Kết quả mẫu: bảng so sánh theo RAM, ROM và giá.'
      },
      fallback: {
        title: 'Tiếp tục tư vấn khi truy xuất vector trả về rỗng',
        trace: [
          ['Nhận yêu cầu tư vấn', 'Lấy điều kiện về ngân sách và danh mục từ câu hỏi.'],
          ['Truy xuất vector', 'ChromaDB không trả về sản phẩm phù hợp trong tình huống mẫu.'],
          ['Truy vấn dự phòng', 'Dùng SQL để tìm trong danh mục theo điều kiện đã nhận diện.'],
          ['Tổng hợp phản hồi', 'Đưa sản phẩm tìm được từ SQL vào ngữ cảnh để tạo câu trả lời.']
        ],
        outcome: 'Kết quả mẫu: dùng dữ liệu SQL nếu tìm thấy sản phẩm phù hợp.'
      }
    },
    steps: [
      { name: 'Nhận xe', role: 'Tài xế' },
      { name: 'Xuất bến', role: 'Quản lý' },
      { name: 'Trả xe', role: 'Tài xế' },
      { name: 'Xác minh', role: 'Điều vận' },
      { name: 'Hoàn tất', role: 'Quản lý' }
    ],
    ask: (next) => `Bước tiếp theo: ${next.name}. Bạn thao tác với vai trò nào?`,
    tripDone: 'Chuyến xe đã hoàn tất.',
    locked: 'Dữ liệu bàn giao: đã khóa',
    editable: 'Dữ liệu bàn giao: còn sửa được',
    newTrip: 'Chuyến mới, chưa ai nhận xe. Thử chọn sai vai trò để xem hệ thống chặn.',
    tripOver: 'Chuyến đã kết thúc. Chạy lại để thử từ đầu.',
    moved: (role, step, next) => `${role} đã chuyển chuyến sang “${step.name}”. ${next ? `Thông báo gửi tới ${next.role}.` : 'Toàn bộ quy trình đã xong.'}`,
    blocked: (role, step) => `Bị chặn: ${role} không có quyền thực hiện “${step.name}”. Bước này thuộc về ${step.role}.`,
    jobs: [
      { name: 'Đường giao thông mẫu', step: 3 },
      { name: 'Trường học mẫu', step: 7 },
      { name: 'Nhà văn hóa mẫu', step: 10 },
      { name: 'Kênh thoát nước mẫu', step: 5 }
    ],
    step: 'Bước',
    range: (from, to) => `Bước ${from} đến ${to}`,
    noMatch: 'Không có dự án nào khớp. Thử “truong hoc” hoặc “duong”.',
    count: (n) => `${n} dự án`
  },
  en: {
    cases: {
      recommend: {
        title: 'Find a laptop under VND 20 million',
        trace: [
          ['Classify the request', 'Detect the need for advice and the VND 20 million budget.'],
          ['Retrieve data', 'Find matching products in the indexed catalog.'],
          ['Compose the answer', 'Pass the products found to Gemini as context.']
        ],
        outcome: 'Sample result: suggests suitable options and explains their strengths.'
      },
      compare: {
        title: 'Compare the specs of two products',
        trace: [
          ['Classify the request', 'Detect that the buyer wants a comparison.'],
          ['Read catalog data', 'Get the RAM, ROM and price of each product.'],
          ['Present the data', 'Put the specs side by side so they are easy to compare.']
        ],
        outcome: 'Sample result: a comparison table of RAM, ROM and price.'
      },
      fallback: {
        title: 'Keep helping when the vector search is empty',
        trace: [
          ['Receive the request', 'Take the budget and category from the question.'],
          ['Search vectors', 'ChromaDB returns no matching product in this scenario.'],
          ['Run the fallback query', 'Use SQL to search the catalog with the same conditions.'],
          ['Compose the answer', 'Pass the products found by SQL as context for the answer.']
        ],
        outcome: 'Sample result: uses SQL data if a matching product is found.'
      }
    },
    steps: [
      { name: 'Pick up', role: 'Driver' },
      { name: 'Depart', role: 'Manager' },
      { name: 'Return', role: 'Driver' },
      { name: 'Verify', role: 'Dispatcher' },
      { name: 'Complete', role: 'Manager' }
    ],
    ask: (next) => `Next step: ${next.name}. Which role are you acting as?`,
    tripDone: 'The trip is complete.',
    locked: 'Handover data: locked',
    editable: 'Handover data: editable',
    newTrip: 'New trip, vehicle not picked up yet. Try the wrong role to see the system block it.',
    tripOver: 'This trip has ended. Restart to try again.',
    moved: (role, step, next) => `${role} moved the trip to “${step.name}”. ${next ? `${next.role} has been notified.` : 'The whole workflow is done.'}`,
    blocked: (role, step) => `Blocked: ${role} is not allowed to do “${step.name}”. This step belongs to the ${step.role}.`,
    jobs: [
      { name: 'Đường giao thông mẫu (road)', step: 3 },
      { name: 'Trường học mẫu (school)', step: 7 },
      { name: 'Nhà văn hóa mẫu (community hall)', step: 10 },
      { name: 'Kênh thoát nước mẫu (drainage canal)', step: 5 }
    ],
    step: 'Step',
    range: (from, to) => `Steps ${from} to ${to}`,
    noMatch: 'No matching project. Try “truong hoc” or “duong”.',
    count: (n) => `${n} ${n === 1 ? 'project' : 'projects'}`
  }
}[document.documentElement.lang === 'en' ? 'en' : 'vi'];

function press(buttons, active) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button === active));
}

/* Tên ở đầu trang: các chữ gần con trỏ nhấc lên rồi trở về chỗ cũ. */
function liftName(name) {
  const letters = $$('.line span', name).map((el) => ({ el, now: 0, goal: 0 }));
  let frame = 0;

  function aim(x, y) {
    const box = name.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(name).fontSize);
    for (const letter of letters) {
      const { el } = letter;
      const dx = box.left + el.offsetLeft - name.offsetLeft + el.offsetWidth / 2 - x;
      const dy = box.top + el.offsetTop - name.offsetTop + el.offsetHeight / 2 - y;
      letter.goal = -0.11 * size * Math.exp(-((Math.hypot(dx, dy) / (size * 0.6)) ** 2));
    }
    run();
  }

  function rest() {
    for (const letter of letters) letter.goal = 0;
    run();
  }

  function step() {
    let moving = false;
    for (const letter of letters) {
      letter.now += (letter.goal - letter.now) * 0.16;
      if (Math.abs(letter.goal - letter.now) > 0.1) moving = true;
      else letter.now = letter.goal;
      letter.el.style.transform = `translateY(${letter.now.toFixed(1)}px)`;
    }
    frame = moving ? requestAnimationFrame(step) : 0;
  }

  function run() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  let touched = false;
  name.addEventListener('pointermove', (event) => { touched = true; aim(event.clientX, event.clientY); });
  name.addEventListener('pointerleave', rest);

  /* Một nhịp lướt qua tên khi mở trang, dừng ngay nếu người xem đã chạm vào tên. */
  const start = performance.now();
  (function sweep(time) {
    if (touched) return;
    const progress = Math.max(0, time - start) / 1200;
    if (progress >= 1) return rest();
    const box = name.getBoundingClientRect();
    aim(box.left + box.width * progress, box.top + box.height * progress);
    requestAnimationFrame(sweep);
  })(start);
}

const name = $('.name');
if (name && !calm.matches) liftName(name);

/* Demo chatbot RAG */
const legs = {
  recommend: [['w-ask', 'classify'], ['w-chroma', 'chroma'], ['w-chroma-out', 'answer']],
  compare: [['w-ask', 'classify'], ['w-sql', 'sql'], ['w-sql-out', 'answer']],
  fallback: [['w-ask', 'classify'], ['w-chroma', 'chroma', true], ['w-cross', 'sql'], ['w-sql-out', 'answer']]
};

function setUpRag(demo) {
  const packet = $('.packet', demo);
  const traceList = $('.trace', demo);
  const outcome = $('.outcome', demo);
  const buttons = $$('.choice', demo);
  let turn = 0;

  function travel(wire, current) {
    const length = wire.getTotalLength();
    return new Promise((resolve) => {
      const start = performance.now();
      (function step(time) {
        if (current !== turn) return resolve();
        const t = Math.min(1, Math.max(0, time - start) / 620);
        const eased = t < 0.5 ? 2 * t * t : 1 - ((2 - 2 * t) ** 2) / 2;
        const point = wire.getPointAtLength(length * eased);
        packet.setAttribute('cx', point.x);
        packet.setAttribute('cy', point.y);
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      })(start);
    });
  }

  async function play(key) {
    const current = ++turn;
    const scenario = { ...words.cases[key], legs: legs[key] };
    $('#scenario').textContent = scenario.title;
    outcome.textContent = scenario.outcome;
    outcome.classList.toggle('wait', !calm.matches);
    traceList.innerHTML = scenario.trace.map(([title, desc]) => `<li><strong>${title}</strong><span>${desc}</span></li>`).join('');
    const rows = $$('li', traceList);
    for (const node of $$('.node', demo)) node.classList.remove('on', 'miss');
    $('#n-ask').classList.add('on');
    for (const [i, [wire, node, miss]] of scenario.legs.entries()) {
      if (!calm.matches) await travel($(`#${wire}`), current);
      if (current !== turn) return;
      $(`#n-${node}`).classList.add(miss ? 'miss' : 'on');
      /* Mỗi lúc chỉ hiện lời giải thích của bước đang chạy. */
      if (rows[i]) rows.forEach((row, j) => row.classList.toggle('on', j === i));
      if (!calm.matches) await new Promise((resolve) => setTimeout(resolve, 900));
      if (current !== turn) return;
    }
    outcome.classList.remove('wait');
    const end = $(`#${scenario.legs.at(-1)[0]}`);
    const point = end.getPointAtLength(end.getTotalLength());
    packet.setAttribute('cx', point.x);
    packet.setAttribute('cy', point.y);
  }

  for (const button of buttons) {
    button.addEventListener('click', () => { press(buttons, button); play(button.dataset.case); });
  }
  if (calm.matches) return void play('recommend');
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    if (!turn) play('recommend');
  }, { threshold: 0.4 }).observe(demo);
}

const rag = $('.rag');
if (rag) setUpRag(rag);

/* Demo điều vận: mỗi bước chỉ một vai trò được chuyển trạng thái */
const { steps } = words;

function setUpDispatch(demo) {
  const road = $('.road', demo);
  const truck = $('.truck', demo);
  const log = $('.log', demo);
  const stops = $$('.stops li', demo);
  let done = 0;

  function draw(message) {
    road.style.setProperty('--at', Math.max(0, done - 1) / (steps.length - 1));
    stops.forEach((stop, i) => stop.classList.toggle('done', i < done));
    $('.ask', demo).textContent = done < steps.length
      ? words.ask(steps[done])
      : words.tripDone;
    $('.lock-state', demo).textContent = done >= 2 ? words.locked : words.editable;
    log.textContent = message;
  }

  demo.addEventListener('click', (event) => {
    if (event.target.closest('.reset')) {
      done = 0;
      return draw(words.newTrip);
    }
    const role = event.target.closest('[data-role]')?.dataset.role;
    if (!role) return;
    if (done === steps.length) return draw(words.tripOver);
    const step = steps[done];
    if (role === step.role) {
      done += 1;
      return draw(words.moved(role, step, steps[done]));
    }
    draw(words.blocked(role, step));
    truck.classList.remove('no');
    void truck.getBoundingClientRect();
    truck.classList.add('no');
  });
}

const dispatch = $('.dispatch');
if (dispatch) setUpDispatch(dispatch);

/* Demo theo dõi tiến độ, dùng dữ liệu mẫu */
const { jobs } = words;
const fold = (text) => text.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '').trim();

function setUpProgress(demo) {
  const board = $('.board', demo);
  const input = $('input', demo);
  const buttons = $$('.choice', demo);
  let view = 'matrix';

  function card(job, extra = '') {
    return `<li class="job" style="view-transition-name:job-${jobs.indexOf(job)}"><div class="job-top"><b>${job.name}</b> <small>${words.step} ${job.step}/12</small></div>${extra}</li>`;
  }
  const views = {
    matrix: (list) => `<ul class="matrix">${list.map((job) => card(job, `<div class="cells" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i class="${i + 1 < job.step ? 'f' : i + 1 === job.step ? 'now' : ''}"></i>`).join('')}</div>`)).join('')}</ul>`,
    kanban: (list) => `<div class="kanban">${[1, 5, 9].map((from) => `<div><h4>${words.range(from, from + 3)}</h4><ul>${list.filter((job) => job.step >= from && job.step < from + 4).map((job) => card(job)).join('')}</ul></div>`).join('')}</div>`,
    time: (list) => `<ul class="time">${list.map((job) => card(job, `<div class="track" aria-hidden="true" style="--p:${(job.step / 12) * 100}%"><i></i><em></em></div>`)).join('')}</ul>`
  };

  function draw() {
    const query = fold(input.value);
    const list = jobs.filter((job) => fold(job.name).includes(query));
    board.innerHTML = list.length ? views[view](list) : `<p class="none">${words.noMatch}</p>`;
    $('.count', demo).textContent = words.count(list.length);
  }

  input.addEventListener('input', draw);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      press(buttons, button);
      view = button.dataset.view;
      if (document.startViewTransition && !calm.matches && window.innerWidth > 760) document.startViewTransition(draw);
      else draw();
    });
  }
  draw();
}

const progress = $('.progress');
if (progress) setUpProgress(progress);
