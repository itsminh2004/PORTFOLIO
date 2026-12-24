const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function press(buttons, active) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button === active));
}

/* Tên ở đầu trang: chữ gần con trỏ giãn ra, các chữ còn lại co vào nên bề ngang dòng gần như không đổi. */
function stretchName(name) {
  const lines = $$('.line', name).map((line) => $$('span', line).map((el) => ({ el, now: 94, goal: 94 })));
  const letters = lines.flat();
  let frame = 0;

  function aim(x, y) {
    const size = parseFloat(getComputedStyle(name).fontSize);
    for (const line of lines) {
      const pull = line.map(({ el }) => {
        const box = el.getBoundingClientRect();
        const distance = Math.hypot(box.left + box.width / 2 - x, (box.top + box.height / 2 - y) * 0.7);
        return Math.exp(-((distance / (size * 0.75)) ** 2));
      });
      const mean = pull.reduce((sum, value) => sum + value, 0) / pull.length;
      line.forEach((letter, i) => {
        letter.goal = Math.min(125, Math.max(62, 94 + 62 * (pull[i] - mean)));
      });
    }
    run();
  }

  function rest() {
    for (const letter of letters) letter.goal = 94;
    run();
  }

  function step() {
    let moving = false;
    for (const letter of letters) {
      letter.now += (letter.goal - letter.now) * 0.14;
      if (Math.abs(letter.goal - letter.now) > 0.1) moving = true;
      else letter.now = letter.goal;
      letter.el.style.fontStretch = `${letter.now.toFixed(1)}%`;
    }
    frame = moving ? requestAnimationFrame(step) : 0;
  }

  function run() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  let touched = false;
  name.addEventListener('pointermove', (event) => { touched = true; aim(event.clientX, event.clientY); });
  name.addEventListener('pointerleave', rest);

  /* Một nhịp quét khi mở trang, dừng ngay nếu người xem đã chạm vào tên. */
  const start = performance.now();
  (function sweep(time) {
    if (touched) return;
    const progress = Math.max(0, time - start) / 1500;
    if (progress >= 1) return rest();
    const box = name.getBoundingClientRect();
    aim(box.left + box.width * progress, box.top + box.height * progress);
    requestAnimationFrame(sweep);
  })(start);
}

const name = $('.name');
if (name && !calm.matches) document.fonts.ready.then(() => stretchName(name));

/* Demo chatbot RAG */
const cases = {
  recommend: {
    title: 'Tìm laptop trong ngân sách 20 triệu',
    legs: [['w-ask', 'classify'], ['w-chroma', 'chroma'], ['w-chroma-out', 'answer']],
    trace: [
      ['Phân loại yêu cầu', 'Nhận diện nhu cầu tư vấn và ngân sách 20 triệu.'],
      ['Truy xuất dữ liệu', 'Tìm sản phẩm phù hợp trong danh mục đã lập chỉ mục.'],
      ['Tổng hợp phản hồi', 'Đưa thông tin sản phẩm tìm được vào ngữ cảnh cho Gemini.']
    ],
    outcome: 'Kết quả mẫu: gợi ý các lựa chọn phù hợp và giải thích điểm nổi bật.'
  },
  compare: {
    title: 'So sánh cấu hình hai sản phẩm',
    legs: [['w-ask', 'classify'], ['w-sql', 'sql'], ['w-sql-out', 'answer']],
    trace: [
      ['Phân loại yêu cầu', 'Nhận diện ý định so sánh.'],
      ['Đọc dữ liệu danh mục', 'Lấy cấu hình RAM, ROM và giá của từng sản phẩm.'],
      ['Trình bày dữ liệu', 'Đặt các thông số cạnh nhau để người mua dễ đối chiếu.']
    ],
    outcome: 'Kết quả mẫu: bảng so sánh theo RAM, ROM và giá.'
  },
  fallback: {
    title: 'Tiếp tục tư vấn khi truy xuất vector trả về rỗng',
    legs: [['w-ask', 'classify'], ['w-chroma', 'chroma', true], ['w-cross', 'sql'], ['w-sql-out', 'answer']],
    trace: [
      ['Nhận yêu cầu tư vấn', 'Lấy điều kiện về ngân sách và danh mục từ câu hỏi.'],
      ['Truy xuất vector', 'ChromaDB không trả về sản phẩm phù hợp trong tình huống mẫu.'],
      ['Truy vấn dự phòng', 'Dùng SQL để tìm trong danh mục theo điều kiện đã nhận diện.']
    ],
    outcome: 'Kết quả mẫu: dùng dữ liệu SQL nếu tìm thấy sản phẩm phù hợp.'
  }
};

function setUpRag(demo) {
  const packet = $('.packet', demo);
  const rows = $$('.trace li', demo);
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
    const scenario = cases[key];
    $('#scenario').textContent = scenario.title;
    $('.outcome', demo).textContent = scenario.outcome;
    rows.forEach((row, i) => {
      $('strong', row).textContent = scenario.trace[i][0];
      $('span', row).textContent = scenario.trace[i][1];
      row.classList.toggle('on', calm.matches);
    });
    for (const node of $$('.node', demo)) node.classList.remove('on', 'miss');
    $('#n-ask').classList.add('on');
    for (const [i, [wire, node, miss]] of scenario.legs.entries()) {
      if (!calm.matches) await travel($(`#${wire}`), current);
      if (current !== turn) return;
      $(`#n-${node}`).classList.add(miss ? 'miss' : 'on');
      rows[i]?.classList.add('on');
      if (!calm.matches) await new Promise((resolve) => setTimeout(resolve, 320));
      if (current !== turn) return;
    }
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
const steps = [
  { name: 'Nhận xe', role: 'Tài xế' },
  { name: 'Xuất bến', role: 'Quản lý' },
  { name: 'Trả xe', role: 'Tài xế' },
  { name: 'Xác minh', role: 'Điều vận' },
  { name: 'Hoàn tất', role: 'Quản lý' }
];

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
      ? `Bước tiếp theo: ${steps[done].name}. Bạn thao tác với vai trò nào?`
      : 'Chuyến xe đã hoàn tất.';
    $('.lock-state', demo).textContent = done >= 2 ? 'Dữ liệu bàn giao: đã khóa' : 'Dữ liệu bàn giao: còn sửa được';
    log.textContent = message;
  }

  demo.addEventListener('click', (event) => {
    if (event.target.closest('.reset')) {
      done = 0;
      return draw('Chuyến mới, chưa ai nhận xe. Thử chọn sai vai trò để xem hệ thống chặn.');
    }
    const role = event.target.closest('[data-role]')?.dataset.role;
    if (!role) return;
    if (done === steps.length) return draw('Chuyến đã kết thúc. Chạy lại để thử từ đầu.');
    const step = steps[done];
    if (role === step.role) {
      done += 1;
      return draw(`${role} đã chuyển chuyến sang “${step.name}”. ${done < steps.length ? `Thông báo gửi tới ${steps[done].role}.` : 'Toàn bộ quy trình đã xong.'}`);
    }
    draw(`Bị chặn: ${role} không có quyền thực hiện “${step.name}”. Bước này thuộc về ${step.role}.`);
    truck.classList.remove('no');
    void truck.getBoundingClientRect();
    truck.classList.add('no');
  });
}

const dispatch = $('.dispatch');
if (dispatch) setUpDispatch(dispatch);

/* Demo theo dõi tiến độ, dùng dữ liệu mẫu */
const jobs = [
  { name: 'Đường giao thông mẫu', step: 3 },
  { name: 'Trường học mẫu', step: 7 },
  { name: 'Nhà văn hóa mẫu', step: 10 },
  { name: 'Kênh thoát nước mẫu', step: 5 }
];
const fold = (text) => text.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '').trim();

function setUpProgress(demo) {
  const board = $('.board', demo);
  const input = $('input', demo);
  const buttons = $$('.choice', demo);
  let view = 'matrix';

  function card(job, extra = '') {
    return `<li class="job" style="view-transition-name:job-${jobs.indexOf(job)}"><div class="job-top"><b>${job.name}</b> <small>Bước ${job.step}/12</small></div>${extra}</li>`;
  }
  const views = {
    matrix: (list) => `<ul class="matrix">${list.map((job) => card(job, `<div class="cells" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i class="${i + 1 < job.step ? 'f' : i + 1 === job.step ? 'now' : ''}"></i>`).join('')}</div>`)).join('')}</ul>`,
    kanban: (list) => `<div class="kanban">${[1, 5, 9].map((from) => `<div><h4>Bước ${from} đến ${from + 3}</h4><ul>${list.filter((job) => job.step >= from && job.step < from + 4).map((job) => card(job)).join('')}</ul></div>`).join('')}</div>`,
    time: (list) => `<ul class="time">${list.map((job) => card(job, `<div class="track" aria-hidden="true" style="--p:${(job.step / 12) * 100}%"><i></i><em></em></div>`)).join('')}</ul>`
  };

  function draw() {
    const query = fold(input.value);
    const list = jobs.filter((job) => fold(job.name).includes(query));
    board.innerHTML = list.length ? views[view](list) : '<p class="none">Không có dự án nào khớp. Thử “truong hoc” hoặc “duong”.</p>';
    $('.count', demo).textContent = `${list.length} dự án`;
  }

  input.addEventListener('input', draw);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      press(buttons, button);
      view = button.dataset.view;
      if (document.startViewTransition && !calm.matches) document.startViewTransition(draw);
      else draw();
    });
  }
  draw();
}

const progress = $('.progress');
if (progress) setUpProgress(progress);
