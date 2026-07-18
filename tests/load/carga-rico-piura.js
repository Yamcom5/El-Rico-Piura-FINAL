import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = 'https://el-rico-piura-final-smkc.vercel.app';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 50 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<3000'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const home = http.get(`${BASE}/`);
  check(home, {
    'home responde 200': (r) => r.status === 200,
    'home < 3s': (r) => r.timings.duration < 3000,
  });
  sleep(1);

  const menu = http.get(`${BASE}/menu`);
  check(menu, {
    'menu responde 200': (r) => r.status === 200,
    'menu < 3s': (r) => r.timings.duration < 3000,
  });
  sleep(2);
}
