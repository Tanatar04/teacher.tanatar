// Шпаргалки: формулы по разделам курса. Формулы — в LaTeX (рисуются KaTeX как в учебнике).
// Строка: [подпись, формула] — подпись может содержать $…$; формула без $.

export type FRow = [string, string];
export type FGroup = { title: string; rows: FRow[]; tip?: string };
export type FSheet = { num: string; name: string; icon: string; groups: FGroup[] };

const R = String.raw;

export const ENT_SHEETS: FSheet[] = [
  {
    num: '01', name: 'Числа', icon: '√',
    groups: [
      { title: 'Корень n-й степени', rows: [
        ['Определение', R`\sqrt[n]{a}=b \iff b^n=a`],
        ['Корень из произведения', R`\sqrt[n]{ab}=\sqrt[n]{a}\cdot\sqrt[n]{b}`],
        ['Корень из дроби', R`\sqrt[n]{\dfrac{a}{b}}=\dfrac{\sqrt[n]{a}}{\sqrt[n]{b}}`],
        ['Корень из корня', R`\sqrt[n]{\sqrt[k]{a}}=\sqrt[nk]{a}`],
        ['Степень корня', R`\left(\sqrt[n]{a}\right)^k=\sqrt[n]{a^k}`],
        ['Основное свойство', R`\sqrt[nk]{a^{mk}}=\sqrt[n]{a^m}`],
        ['Чётная степень', R`\sqrt[2k]{a^{2k}}=|a|,\qquad \sqrt{a^2}=|a|`],
        ['Нечётная степень', R`\sqrt[2k+1]{a^{2k+1}}=a,\qquad \sqrt[3]{-a}=-\sqrt[3]{a}`],
        ['Вынесение множителя', R`\sqrt{a^2b}=|a|\sqrt{b}`],
        ['Избавление от иррациональности', R`\dfrac{1}{\sqrt{a}-\sqrt{b}}=\dfrac{\sqrt{a}+\sqrt{b}}{a-b}`],
      ], tip: 'Корень чётной степени из отрицательного числа не существует: $\\sqrt{-4}$ — нет смысла, а $\\sqrt[3]{-8}=-2$.' },
      { title: 'Степени', rows: [
        ['Произведение степеней', R`a^m\cdot a^n=a^{m+n}`],
        ['Частное степеней', R`a^m:a^n=a^{m-n}`],
        ['Степень степени', R`\left(a^m\right)^n=a^{mn}`],
        ['Степень произведения', R`(ab)^n=a^n b^n`],
        ['Степень дроби', R`\left(\dfrac{a}{b}\right)^n=\dfrac{a^n}{b^n}`],
        ['Нулевая степень', R`a^0=1\quad (a\neq 0)`],
        ['Отрицательная степень', R`a^{-n}=\dfrac{1}{a^n},\qquad \left(\dfrac{a}{b}\right)^{-n}=\left(\dfrac{b}{a}\right)^n`],
        ['Дробная степень', R`a^{\frac{m}{n}}=\sqrt[n]{a^m}\quad (a>0)`],
      ] },
      { title: 'Формулы сокращённого умножения', rows: [
        ['Квадрат суммы', R`(a+b)^2=a^2+2ab+b^2`],
        ['Квадрат разности', R`(a-b)^2=a^2-2ab+b^2`],
        ['Разность квадратов', R`a^2-b^2=(a-b)(a+b)`],
        ['Куб суммы', R`(a+b)^3=a^3+3a^2b+3ab^2+b^3`],
        ['Куб разности', R`(a-b)^3=a^3-3a^2b+3ab^2-b^3`],
        ['Сумма кубов', R`a^3+b^3=(a+b)(a^2-ab+b^2)`],
        ['Разность кубов', R`a^3-b^3=(a-b)(a^2+ab+b^2)`],
        ['Разложение квадратного трёхчлена', R`ax^2+bx+c=a(x-x_1)(x-x_2)`],
      ] },
      { title: 'Тригонометрия: основное', rows: [
        ['Радианы ↔ градусы', R`\pi\ \text{рад}=180^\circ,\qquad 1^\circ=\dfrac{\pi}{180}`],
        ['На окружности', R`\cos\alpha=x,\quad \sin\alpha=y`],
        ['Тангенс и котангенс', R`\operatorname{tg}\alpha=\dfrac{\sin\alpha}{\cos\alpha},\qquad \operatorname{ctg}\alpha=\dfrac{\cos\alpha}{\sin\alpha}`],
        ['Основное тождество', R`\sin^2\alpha+\cos^2\alpha=1`],
        ['', R`\operatorname{tg}\alpha\cdot\operatorname{ctg}\alpha=1`],
        ['', R`1+\operatorname{tg}^2\alpha=\dfrac{1}{\cos^2\alpha},\qquad 1+\operatorname{ctg}^2\alpha=\dfrac{1}{\sin^2\alpha}`],
        ['Чётность', R`\cos(-\alpha)=\cos\alpha,\quad \sin(-\alpha)=-\sin\alpha,\quad \operatorname{tg}(-\alpha)=-\operatorname{tg}\alpha`],
      ] },
      { title: 'Таблица значений', rows: [
        ['$\\alpha$: $0$, $\\frac{\\pi}{6}$, $\\frac{\\pi}{4}$, $\\frac{\\pi}{3}$, $\\frac{\\pi}{2}$', R`\sin:\ 0,\ \tfrac12,\ \tfrac{\sqrt2}{2},\ \tfrac{\sqrt3}{2},\ 1`],
        ['', R`\cos:\ 1,\ \tfrac{\sqrt3}{2},\ \tfrac{\sqrt2}{2},\ \tfrac12,\ 0`],
        ['', R`\operatorname{tg}:\ 0,\ \tfrac{\sqrt3}{3},\ 1,\ \sqrt3,\ \text{—}`],
        ['$\\pi$ (180°)', R`\sin\pi=0,\quad \cos\pi=-1`],
        ['$\\frac{3\\pi}{2}$ (270°)', R`\sin\tfrac{3\pi}{2}=-1,\quad \cos\tfrac{3\pi}{2}=0`],
      ], tip: 'Знаки по четвертям: I — все «+»; II — только $\\sin$ «+»; III — только $\\operatorname{tg}$ и $\\operatorname{ctg}$ «+»; IV — только $\\cos$ «+».' },
      { title: 'Формулы приведения', rows: [
        ['Через $\\pi$ — функция не меняется', R`\sin(\pi-\alpha)=\sin\alpha,\quad \cos(\pi-\alpha)=-\cos\alpha`],
        ['', R`\sin(\pi+\alpha)=-\sin\alpha,\quad \cos(\pi+\alpha)=-\cos\alpha`],
        ['Через $\\frac{\\pi}{2}$ — функция меняется на «ко-»', R`\sin\left(\tfrac{\pi}{2}-\alpha\right)=\cos\alpha,\quad \cos\left(\tfrac{\pi}{2}-\alpha\right)=\sin\alpha`],
        ['', R`\sin\left(\tfrac{\pi}{2}+\alpha\right)=\cos\alpha,\quad \cos\left(\tfrac{\pi}{2}+\alpha\right)=-\sin\alpha`],
        ['Период', R`\sin(\alpha+2\pi k)=\sin\alpha,\quad \operatorname{tg}(\alpha+\pi k)=\operatorname{tg}\alpha`],
      ], tip: 'Правило: знак ставим тот, который был у исходной функции в этой четверти (считая $\\alpha$ острым).' },
      { title: 'Сложение и двойной угол', rows: [
        ['Синус суммы', R`\sin(\alpha\pm\beta)=\sin\alpha\cos\beta\pm\cos\alpha\sin\beta`],
        ['Косинус суммы', R`\cos(\alpha\pm\beta)=\cos\alpha\cos\beta\mp\sin\alpha\sin\beta`],
        ['Тангенс суммы', R`\operatorname{tg}(\alpha\pm\beta)=\dfrac{\operatorname{tg}\alpha\pm\operatorname{tg}\beta}{1\mp\operatorname{tg}\alpha\operatorname{tg}\beta}`],
        ['Синус двойного угла', R`\sin2\alpha=2\sin\alpha\cos\alpha`],
        ['Косинус двойного угла', R`\cos2\alpha=\cos^2\alpha-\sin^2\alpha`],
        ['', R`\cos2\alpha=2\cos^2\alpha-1=1-2\sin^2\alpha`],
        ['Тангенс двойного угла', R`\operatorname{tg}2\alpha=\dfrac{2\operatorname{tg}\alpha}{1-\operatorname{tg}^2\alpha}`],
        ['Понижение степени', R`\sin^2\alpha=\dfrac{1-\cos2\alpha}{2},\qquad \cos^2\alpha=\dfrac{1+\cos2\alpha}{2}`],
      ] },
    ],
  },
  {
    num: '02', name: 'Уравнения', icon: '=',
    groups: [
      { title: 'Линейные и квадратные', rows: [
        ['Линейное', R`ax+b=0 \Rightarrow x=-\dfrac{b}{a}\quad (a\neq0)`],
        ['Дискриминант', R`D=b^2-4ac`],
        ['Корни', R`x_{1,2}=\dfrac{-b\pm\sqrt{D}}{2a}`],
        ['Чётный коэффициент $b=2k$', R`x_{1,2}=\dfrac{-k\pm\sqrt{k^2-ac}}{a}`],
        ['Сколько корней', R`D>0 \text{ — два},\quad D=0 \text{ — один } \left(x=-\tfrac{b}{2a}\right),\quad D<0 \text{ — нет}`],
        ['Неполные', R`ax^2+bx=0\Rightarrow x=0,\ x=-\tfrac{b}{a};\qquad ax^2+c=0\Rightarrow x^2=-\tfrac{c}{a}`],
      ] },
      { title: 'Теорема Виета', rows: [
        ['Для $x^2+px+q=0$', R`x_1+x_2=-p,\qquad x_1x_2=q`],
        ['Для $ax^2+bx+c=0$', R`x_1+x_2=-\dfrac{b}{a},\qquad x_1x_2=\dfrac{c}{a}`],
        ['Сумма квадратов корней', R`x_1^2+x_2^2=(x_1+x_2)^2-2x_1x_2`],
        ['Если $a+b+c=0$', R`x_1=1,\quad x_2=\dfrac{c}{a}`],
      ] },
      { title: 'Дробно-рациональные', rows: [
        ['Дробь равна нулю', R`\dfrac{f(x)}{g(x)}=0 \iff \begin{cases} f(x)=0\\ g(x)\neq0 \end{cases}`],
      ], tip: 'Всегда выписывайте ОДЗ: знаменатель не равен нулю. Корни, не входящие в ОДЗ, отбрасываем.' },
      { title: 'Тригонометрические уравнения', rows: [
        ['$\\sin x=a,\\ |a|\\le1$', R`x=(-1)^k\arcsin a+\pi k`],
        ['$\\cos x=a,\\ |a|\\le1$', R`x=\pm\arccos a+2\pi k`],
        ['$\\operatorname{tg} x=a$', R`x=\operatorname{arctg} a+\pi k`],
        ['$\\operatorname{ctg} x=a$', R`x=\operatorname{arcctg} a+\pi k`],
        ['Частные случаи', R`\sin x=0\Rightarrow x=\pi k;\quad \sin x=1\Rightarrow x=\tfrac{\pi}{2}+2\pi k;\quad \sin x=-1\Rightarrow x=-\tfrac{\pi}{2}+2\pi k`],
        ['', R`\cos x=0\Rightarrow x=\tfrac{\pi}{2}+\pi k;\quad \cos x=1\Rightarrow x=2\pi k;\quad \cos x=-1\Rightarrow x=\pi+2\pi k`],
        ['Отрицательный аргумент', R`\arcsin(-a)=-\arcsin a,\quad \arccos(-a)=\pi-\arccos a`],
      ], tip: 'Везде $k\\in\\mathbb{Z}$. Если $|a|>1$, у $\\sin x=a$ и $\\cos x=a$ корней нет.' },
      { title: 'Иррациональные уравнения', rows: [
        ['Основной вид', R`\sqrt{f(x)}=g(x) \iff \begin{cases} f(x)=g^2(x)\\ g(x)\ge0 \end{cases}`],
        ['Два корня', R`\sqrt{f(x)}=\sqrt{g(x)} \iff \begin{cases} f(x)=g(x)\\ f(x)\ge0 \end{cases}`],
      ], tip: 'После возведения в квадрат обязательно сделайте проверку — могут появиться посторонние корни.' },
      { title: 'Показательные уравнения', rows: [
        ['Одинаковые основания ($a>0,\\ a\\neq1$)', R`a^{f(x)}=a^{g(x)} \iff f(x)=g(x)`],
        ['Через логарифм', R`a^x=b \iff x=\log_a b\quad (b>0)`],
        ['Замена', R`a^{2x}+p\,a^x+q=0:\quad t=a^x>0`],
      ] },
      { title: 'Логарифмы', rows: [
        ['Определение ($a>0,\\ a\\neq1,\\ b>0$)', R`\log_a b=c \iff a^c=b`],
        ['Основное тождество', R`a^{\log_a b}=b`],
        ['', R`\log_a 1=0,\qquad \log_a a=1`],
        ['Логарифм произведения', R`\log_a (bc)=\log_a b+\log_a c`],
        ['Логарифм частного', R`\log_a \dfrac{b}{c}=\log_a b-\log_a c`],
        ['Логарифм степени', R`\log_a b^k=k\log_a b,\qquad \log_{a^m} b=\dfrac{1}{m}\log_a b`],
        ['Переход к новому основанию', R`\log_a b=\dfrac{\log_c b}{\log_c a},\qquad \log_a b=\dfrac{1}{\log_b a}`],
        ['Обозначения', R`\lg b=\log_{10} b,\qquad \ln b=\log_e b`],
        ['Логарифмическое уравнение', R`\log_a f(x)=\log_a g(x)`],
        ['', R`\iff \begin{cases} f(x)=g(x)\\ f(x)>0 \end{cases}`],
      ] },
    ],
  },
  {
    num: '03', name: 'Системы уравнений', icon: '{',
    groups: [
      { title: 'Способы решения', rows: [
        ['Подстановка', R`\begin{cases} y=kx+b\\ f(x,y)=0 \end{cases} \Rightarrow f(x,\,kx+b)=0`],
        ['Сложение — уравниваем коэффициенты при $x$ или $y$ и складываем', R`\begin{cases} a_1x+b_1y=c_1\\ a_2x+b_2y=c_2 \end{cases}`],
        ['Сколько решений (линейная)', R`\dfrac{a_1}{a_2}\neq\dfrac{b_1}{b_2}\ \text{— одно};\quad \dfrac{a_1}{a_2}=\dfrac{b_1}{b_2}\neq\dfrac{c_1}{c_2}\ \text{— нет};\quad \dfrac{a_1}{a_2}=\dfrac{b_1}{b_2}=\dfrac{c_1}{c_2}\ \text{— бесконечно много}`],
        ['Симметричная система', R`\begin{cases} x+y=s\\ xy=p \end{cases} \Rightarrow t^2-st+p=0`],
        ['Полезная замена', R`x^2+y^2=(x+y)^2-2xy`],
      ], tip: 'В показательных и логарифмических системах сначала приводят каждое уравнение к простому виду ($x+y=…$), потом решают как обычную систему. Не забывайте про ОДЗ логарифмов.' },
    ],
  },
  {
    num: '04', name: 'Неравенства', icon: '<',
    groups: [
      { title: 'Линейные и квадратные', rows: [
        ['Деление на отрицательное', R`-2x>6 \Rightarrow x<-3\quad \text{(знак меняется!)}`],
        ['$ax^2+bx+c>0,\ a>0,\ D>0$', R`x<x_1\ \text{или}\ x>x_2`],
        ['$ax^2+bx+c<0,\ a>0,\ D>0$', R`x_1<x<x_2`],
        ['$a>0,\ D<0$', R`ax^2+bx+c>0\ \text{при всех}\ x`],
      ], tip: 'Метод интервалов: найти нули числителя и знаменателя, отметить на прямой (нули знаменателя — всегда выколотые), расставить знаки справа налево, начиная с «+», если старший коэффициент положителен.' },
      { title: 'Модуль', rows: [
        ['Определение', R`|a|=\begin{cases} a, & a\ge0\\ -a, & a<0 \end{cases}`],
        ['', R`|x|<a \iff -a<x<a`],
        ['', R`|x|>a \iff x<-a\ \text{или}\ x>a`],
      ] },
      { title: 'Тригонометрические', rows: [
        ['$\\sin x>a,\\ |a|<1$', R`\arcsin a+2\pi k<x<\pi-\arcsin a+2\pi k`],
        ['$\\cos x>a,\\ |a|<1$', R`-\arccos a+2\pi k<x<\arccos a+2\pi k`],
        ['$\\operatorname{tg} x>a$', R`\operatorname{arctg} a+\pi k<x<\tfrac{\pi}{2}+\pi k`],
      ] },
      { title: 'Иррациональные', rows: [
        ['', R`\sqrt{f(x)}<g(x) \iff \begin{cases} f(x)\ge0\\ g(x)>0\\ f(x)<g^2(x) \end{cases}`],
        ['', R`\sqrt{f(x)}>g(x) \iff \begin{cases} g(x)<0\\ f(x)\ge0 \end{cases}\ \text{или}\ \begin{cases} g(x)\ge0\\ f(x)>g^2(x) \end{cases}`],
      ] },
      { title: 'Показательные и логарифмические', rows: [
        ['Основание $a>1$ — знак сохраняется', R`a^{f(x)}>a^{g(x)} \iff f(x)>g(x)`],
        ['Основание $0<a<1$ — знак меняется', R`a^{f(x)}>a^{g(x)} \iff f(x)<g(x)`],
        ['Логарифм, $a>1$', R`\log_a f(x)>\log_a g(x) \iff f(x)>g(x)>0`],
        ['Логарифм, $0<a<1$', R`\log_a f(x)>\log_a g(x) \iff 0<f(x)<g(x)`],
      ] },
    ],
  },
  {
    num: '05', name: 'Системы неравенств', icon: '∩',
    groups: [
      { title: 'Как решать', rows: [
        ['Система — пересечение', R`\begin{cases} x>a\\ x<b \end{cases} \iff a<x<b`],
        ['Совокупность — объединение', R`\left[\begin{array}{l} x<a\\ x>b \end{array}\right. \iff x\in(-\infty;a)\cup(b;+\infty)`],
        ['Нет решений', R`\begin{cases} x>5\\ x<2 \end{cases}\ \Rightarrow\ \varnothing`],
      ], tip: 'Решите каждое неравенство отдельно, нарисуйте все ответы на одной числовой прямой и возьмите общую часть. Для логарифмов добавьте ОДЗ как ещё одно неравенство системы.' },
    ],
  },
  {
    num: '06', name: 'Последовательности', icon: 'aₙ',
    groups: [
      { title: 'Арифметическая прогрессия', rows: [
        ['Разность', R`d=a_{n+1}-a_n`],
        ['n-й член', R`a_n=a_1+(n-1)d`],
        ['Сумма n членов', R`S_n=\dfrac{a_1+a_n}{2}\cdot n=\dfrac{2a_1+(n-1)d}{2}\cdot n`],
        ['Среднее арифметическое', R`a_n=\dfrac{a_{n-1}+a_{n+1}}{2}`],
        ['Свойство', R`a_m+a_k=a_p+a_q,\ \text{если}\ m+k=p+q`],
      ] },
      { title: 'Геометрическая прогрессия', rows: [
        ['Знаменатель', R`q=\dfrac{b_{n+1}}{b_n}`],
        ['n-й член', R`b_n=b_1\cdot q^{n-1}`],
        ['Сумма n членов', R`S_n=\dfrac{b_1\left(q^n-1\right)}{q-1}\quad (q\neq1)`],
        ['Среднее геометрическое', R`b_n^2=b_{n-1}\cdot b_{n+1}`],
        ['Бесконечно убывающая $|q|<1$', R`S=\dfrac{b_1}{1-q}`],
      ] },
    ],
  },
  {
    num: '07', name: 'Анализ и моделирование', icon: "f′",
    groups: [
      { title: 'Таблица производных', rows: [
        ['Константа и степень', R`C'=0,\qquad \left(x^n\right)'=nx^{n-1},\qquad x'=1`],
        ['Корень и дробь', R`\left(\sqrt{x}\right)'=\dfrac{1}{2\sqrt{x}},\qquad \left(\dfrac{1}{x}\right)'=-\dfrac{1}{x^2}`],
        ['Тригонометрия', R`(\sin x)'=\cos x,\quad (\cos x)'=-\sin x`],
        ['', R`(\operatorname{tg} x)'=\dfrac{1}{\cos^2x},\quad (\operatorname{ctg} x)'=-\dfrac{1}{\sin^2x}`],
        ['Показательная', R`\left(e^x\right)'=e^x,\qquad \left(a^x\right)'=a^x\ln a`],
        ['Логарифм', R`(\ln x)'=\dfrac{1}{x},\qquad (\log_a x)'=\dfrac{1}{x\ln a}`],
      ] },
      { title: 'Правила дифференцирования', rows: [
        ['Сумма', R`(u\pm v)'=u'\pm v'`],
        ['Константа', R`(Cu)'=Cu'`],
        ['Произведение', R`(uv)'=u'v+uv'`],
        ['Частное', R`\left(\dfrac{u}{v}\right)'=\dfrac{u'v-uv'}{v^2}`],
        ['Сложная функция', R`\big(f(g(x))\big)'=f'(g(x))\cdot g'(x)`],
      ] },
      { title: 'Касательная и смысл производной', rows: [
        ['Угловой коэффициент', R`k=f'(x_0)=\operatorname{tg}\alpha`],
        ['Уравнение касательной', R`y=f(x_0)+f'(x_0)(x-x_0)`],
        ['Скорость и ускорение', R`v(t)=s'(t),\qquad a(t)=v'(t)`],
      ] },
      { title: 'Исследование функции', rows: [
        ['Возрастает / убывает', R`f'(x)>0\ \Rightarrow\ \nearrow,\qquad f'(x)<0\ \Rightarrow\ \searrow`],
        ['Критические точки', R`f'(x)=0\ \text{или не существует}`],
        ['Максимум', R`f' \text{ меняет знак с «+» на «−»}`],
        ['Минимум', R`f' \text{ меняет знак с «−» на «+»}`],
      ], tip: 'Наибольшее и наименьшее значение на отрезке $[a;b]$: найдите критические точки внутри отрезка и сравните значения $f$ в них и на концах $a$, $b$.' },
      { title: 'Первообразная и интеграл', rows: [
        ['Степень', R`\int x^n\,dx=\dfrac{x^{n+1}}{n+1}+C\quad (n\neq-1)`],
        ['', R`\int \dfrac{dx}{x}=\ln|x|+C,\qquad \int e^x\,dx=e^x+C`],
        ['Тригонометрия', R`\int \sin x\,dx=-\cos x+C,\qquad \int \cos x\,dx=\sin x+C`],
        ['', R`\int \dfrac{dx}{\cos^2x}=\operatorname{tg} x+C`],
        ['Линейный аргумент', R`\int f(kx+b)\,dx=\dfrac{1}{k}F(kx+b)+C`],
        ['Формула Ньютона–Лейбница', R`\int_a^b f(x)\,dx=F(b)-F(a)`],
        ['Площадь между графиками', R`S=\int_a^b \big(f(x)-g(x)\big)\,dx,\quad f(x)\ge g(x)`],
      ] },
      { title: 'Проценты и задачи', rows: [
        ['p% от числа', R`a\cdot\dfrac{p}{100}`],
        ['Увеличить на p%', R`a\cdot\left(1+\dfrac{p}{100}\right)`],
        ['Сложные проценты', R`S=S_0\left(1+\dfrac{p}{100}\right)^n`],
        ['Движение', R`s=vt,\qquad v_{\text{по теч.}}=v+v_{\text{теч}},\quad v_{\text{против}}=v-v_{\text{теч}}`],
        ['Работа = производительность × время', R`A=P\cdot t`],
      ] },
    ],
  },
  {
    num: '08', name: 'Планиметрия', icon: '△',
    groups: [
      { title: 'Треугольник', rows: [
        ['Сумма углов', R`\angle A+\angle B+\angle C=180^\circ`],
        ['Неравенство треугольника', R`a<b+c`],
        ['Средняя линия', R`m=\dfrac{a}{2}`],
        ['Медианы делятся', R`2:1\ \text{(считая от вершины)}`],
        ['Площадь', R`S=\dfrac12 ah_a=\dfrac12 ab\sin C`],
        ['Формула Герона', R`S=\sqrt{p(p-a)(p-b)(p-c)},\quad p=\dfrac{a+b+c}{2}`],
        ['Через радиусы', R`S=pr=\dfrac{abc}{4R}`],
        ['Равносторонний', R`S=\dfrac{a^2\sqrt3}{4},\quad h=\dfrac{a\sqrt3}{2},\quad R=\dfrac{a\sqrt3}{3},\quad r=\dfrac{a\sqrt3}{6}`],
      ] },
      { title: 'Прямоугольный треугольник', rows: [
        ['Теорема Пифагора', R`c^2=a^2+b^2`],
        ['Синус, косинус, тангенс', R`\sin A=\dfrac{a}{c},\quad \cos A=\dfrac{b}{c},\quad \operatorname{tg} A=\dfrac{a}{b}`],
        ['Высота к гипотенузе', R`h=\dfrac{ab}{c},\qquad h^2=a_cb_c`],
        ['Катет', R`a^2=c\cdot a_c`],
        ['Радиусы', R`R=\dfrac{c}{2},\qquad r=\dfrac{a+b-c}{2}`],
        ['Площадь', R`S=\dfrac{ab}{2}`],
      ], tip: 'Катет против угла $30^\\circ$ равен половине гипотенузы. Египетские тройки: 3, 4, 5; 5, 12, 13; 8, 15, 17.' },
      { title: 'Теоремы синусов и косинусов', rows: [
        ['Теорема синусов', R`\dfrac{a}{\sin A}=\dfrac{b}{\sin B}=\dfrac{c}{\sin C}=2R`],
        ['Теорема косинусов', R`a^2=b^2+c^2-2bc\cos A`],
        ['Подобие', R`\dfrac{a_1}{a_2}=k,\qquad \dfrac{S_1}{S_2}=k^2`],
      ] },
      { title: 'Четырёхугольники', rows: [
        ['Параллелограмм', R`S=ah=ab\sin\alpha,\qquad d_1^2+d_2^2=2\left(a^2+b^2\right)`],
        ['Прямоугольник', R`S=ab,\qquad d=\sqrt{a^2+b^2}`],
        ['Квадрат', R`S=a^2=\dfrac{d^2}{2},\qquad d=a\sqrt2`],
        ['Ромб', R`S=\dfrac{d_1d_2}{2}=a^2\sin\alpha=ah`],
        ['Трапеция', R`S=\dfrac{a+b}{2}\cdot h,\qquad m=\dfrac{a+b}{2}`],
        ['Любой выпуклый', R`S=\dfrac12 d_1d_2\sin\varphi`],
        ['Сумма углов n-угольника', R`180^\circ(n-2)`],
      ] },
      { title: 'Окружность и круг', rows: [
        ['Длина окружности', R`C=2\pi R`],
        ['Площадь круга', R`S=\pi R^2`],
        ['Длина дуги', R`l=\dfrac{\pi R\alpha}{180^\circ}=R\alpha_{\text{рад}}`],
        ['Площадь сектора', R`S=\dfrac{\pi R^2\alpha}{360^\circ}=\dfrac{R^2\alpha_{\text{рад}}}{2}`],
        ['Вписанный угол', R`\angle=\dfrac12\ \text{дуги},\ \text{опирается на диаметр}\ \Rightarrow 90^\circ`],
        ['Вписанный четырёхугольник', R`\angle A+\angle C=180^\circ`],
        ['Описанный четырёхугольник', R`a+c=b+d`],
        ['Касательная и секущая', R`MT^2=MA\cdot MB`],
        ['Пересекающиеся хорды', R`AE\cdot EB=CE\cdot ED`],
      ] },
      { title: 'Векторы на плоскости', rows: [
        ['Координаты вектора', R`\vec{AB}=(x_2-x_1;\ y_2-y_1)`],
        ['Длина', R`|\vec a|=\sqrt{x^2+y^2}`],
        ['Середина отрезка', R`M\left(\dfrac{x_1+x_2}{2};\ \dfrac{y_1+y_2}{2}\right)`],
        ['Скалярное произведение', R`\vec a\cdot\vec b=|\vec a||\vec b|\cos\varphi=x_1x_2+y_1y_2`],
        ['Перпендикулярность', R`\vec a\perp\vec b \iff x_1x_2+y_1y_2=0`],
        ['Коллинеарность', R`\dfrac{x_1}{x_2}=\dfrac{y_1}{y_2}`],
        ['Уравнение окружности', R`(x-a)^2+(y-b)^2=R^2`],
      ] },
    ],
  },
  {
    num: '09', name: 'Стереометрия', icon: '⬚',
    groups: [
      { title: 'Призма и параллелепипед', rows: [
        ['Объём призмы', R`V=S_{\text{осн}}\cdot h`],
        ['Боковая поверхность прямой призмы', R`S_{\text{бок}}=P_{\text{осн}}\cdot h`],
        ['Полная поверхность', R`S_{\text{полн}}=S_{\text{бок}}+2S_{\text{осн}}`],
        ['Прямоугольный параллелепипед', R`V=abc,\qquad S=2(ab+bc+ac),\qquad d^2=a^2+b^2+c^2`],
        ['Куб', R`V=a^3,\qquad S=6a^2,\qquad d=a\sqrt3`],
      ] },
      { title: 'Пирамида', rows: [
        ['Объём', R`V=\dfrac13 S_{\text{осн}}\cdot h`],
        ['Правильная: боковая поверхность', R`S_{\text{бок}}=\dfrac12 P_{\text{осн}}\cdot l\quad (l\ \text{— апофема})`],
        ['Полная поверхность', R`S_{\text{полн}}=S_{\text{бок}}+S_{\text{осн}}`],
        ['Усечённая пирамида', R`V=\dfrac13 h\left(S_1+\sqrt{S_1S_2}+S_2\right)`],
      ] },
      { title: 'Цилиндр', rows: [
        ['Объём', R`V=\pi R^2h`],
        ['Боковая поверхность', R`S_{\text{бок}}=2\pi Rh`],
        ['Полная поверхность', R`S_{\text{полн}}=2\pi R(h+R)`],
      ] },
      { title: 'Конус', rows: [
        ['Объём', R`V=\dfrac13\pi R^2h`],
        ['Образующая', R`l^2=R^2+h^2`],
        ['Боковая поверхность', R`S_{\text{бок}}=\pi Rl`],
        ['Полная поверхность', R`S_{\text{полн}}=\pi R(l+R)`],
        ['Усечённый конус', R`V=\dfrac13\pi h\left(R^2+Rr+r^2\right),\qquad S_{\text{бок}}=\pi l(R+r)`],
      ] },
      { title: 'Шар и сфера', rows: [
        ['Объём шара', R`V=\dfrac43\pi R^3`],
        ['Площадь сферы', R`S=4\pi R^2`],
        ['Сечение шара', R`r^2=R^2-d^2`],
      ], tip: 'Если все размеры тела увеличить в $k$ раз, площадь поверхности увеличится в $k^2$ раз, а объём — в $k^3$ раз.' },
    ],
  },
  {
    num: '10', name: 'Векторы в пространстве', icon: '→',
    groups: [
      { title: 'Координаты и векторы', rows: [
        ['Координаты вектора', R`\vec{AB}=(x_2-x_1;\ y_2-y_1;\ z_2-z_1)`],
        ['Длина вектора', R`|\vec a|=\sqrt{x^2+y^2+z^2}`],
        ['Расстояние между точками', R`AB=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2+(z_2-z_1)^2}`],
        ['Середина отрезка', R`M\left(\dfrac{x_1+x_2}{2};\ \dfrac{y_1+y_2}{2};\ \dfrac{z_1+z_2}{2}\right)`],
        ['Сумма и умножение на число', R`\vec a+\vec b=(x_1+x_2;\ y_1+y_2;\ z_1+z_2),\qquad k\vec a=(kx;\ ky;\ kz)`],
      ] },
      { title: 'Скалярное произведение и угол', rows: [
        ['Скалярное произведение', R`\vec a\cdot\vec b=x_1x_2+y_1y_2+z_1z_2`],
        ['Угол между векторами', R`\cos\varphi=\dfrac{\vec a\cdot\vec b}{|\vec a|\cdot|\vec b|}`],
        ['Перпендикулярность', R`\vec a\perp\vec b \iff \vec a\cdot\vec b=0`],
        ['Коллинеарность', R`\dfrac{x_1}{x_2}=\dfrac{y_1}{y_2}=\dfrac{z_1}{z_2}`],
      ] },
      { title: 'Сфера и симметрия', rows: [
        ['Уравнение сферы', R`(x-a)^2+(y-b)^2+(z-c)^2=R^2`],
        ['Симметрия относительно начала', R`(x;y;z)\to(-x;-y;-z)`],
        ['Относительно плоскости $Oxy$', R`(x;y;z)\to(x;y;-z)`],
        ['Относительно оси $Ox$', R`(x;y;z)\to(x;-y;-z)`],
        ['Параллельный перенос на $\\vec p(a;b;c)$', R`(x;y;z)\to(x+a;\ y+b;\ z+c)`],
      ] },
    ],
  },
];

export const G6_SHEETS: FSheet[] = [
  {
    num: '1', name: 'Дроби', icon: '½',
    groups: [
      { title: 'Обыкновенные дроби', rows: [
        ['Основное свойство', R`\dfrac{a}{b}=\dfrac{a\cdot k}{b\cdot k}`],
        ['Сложение', R`\dfrac{a}{b}+\dfrac{c}{d}=\dfrac{ad+bc}{bd}`],
        ['Умножение', R`\dfrac{a}{b}\cdot\dfrac{c}{d}=\dfrac{ac}{bd}`],
        ['Деление', R`\dfrac{a}{b}:\dfrac{c}{d}=\dfrac{a}{b}\cdot\dfrac{d}{c}`],
        ['Смешанное число', R`2\tfrac{3}{5}=\dfrac{2\cdot5+3}{5}=\dfrac{13}{5}`],
        ['Взаимно обратные', R`\dfrac{a}{b}\cdot\dfrac{b}{a}=1`],
      ], tip: 'Чтобы сложить дроби с разными знаменателями, приведите их к наименьшему общему знаменателю (НОК знаменателей).' },
      { title: 'НОД и НОК', rows: [
        ['Связь', R`\text{НОД}(a,b)\cdot\text{НОК}(a,b)=a\cdot b`],
        ['Пример: $12=2^2\\cdot3$, $18=2\\cdot3^2$', R`\text{НОД}(12,18)=6,\quad \text{НОК}(12,18)=36`],
      ], tip: 'Признаки делимости: на 2 — последняя цифра чётная; на 3 и 9 — сумма цифр делится на 3 и 9; на 5 — оканчивается на 0 или 5; на 10 — на 0.' },
    ],
  },
  {
    num: '2', name: 'Отношения, пропорции, проценты', icon: '%',
    groups: [
      { title: 'Пропорции', rows: [
        ['Основное свойство', R`\dfrac{a}{b}=\dfrac{c}{d} \iff ad=bc`],
        ['Неизвестный член', R`x=\dfrac{b\cdot c}{d}`],
        ['Прямая пропорциональность', R`y=kx`],
        ['Обратная пропорциональность', R`y=\dfrac{k}{x}`],
        ['Масштаб', R`\text{масштаб}=\dfrac{\text{длина на карте}}{\text{длина на местности}}`],
      ] },
      { title: 'Проценты', rows: [
        ['1 процент', R`1\%=\dfrac{1}{100}=0{,}01`],
        ['p% от числа a', R`a\cdot\dfrac{p}{100}`],
        ['Число по его p%', R`b:\dfrac{p}{100}`],
        ['Сколько процентов b от a', R`\dfrac{b}{a}\cdot100\%`],
      ] },
    ],
  },
  {
    num: '3', name: 'Положительные и отрицательные числа', icon: '±',
    groups: [
      { title: 'Правила знаков', rows: [
        ['Модуль', R`|a|=a\ (a\ge0),\qquad |-a|=a`],
        ['Умножение и деление', R`(+)\cdot(+)=+,\quad (-)\cdot(-)=+,\quad (+)\cdot(-)=-`],
        ['Сложение разных знаков', R`-7+3=-(7-3)=-4`],
        ['Вычитание', R`a-b=a+(-b),\qquad 5-(-3)=5+3=8`],
        ['Раскрытие скобок', R`-(a-b+c)=-a+b-c`],
      ] },
      { title: 'Координатная плоскость', rows: [
        ['Точка', R`A(x;\,y)`],
        ['Расстояние на прямой', R`AB=|x_2-x_1|`],
      ] },
    ],
  },
  {
    num: '4', name: 'Уравнения', icon: 'x',
    groups: [
      { title: 'Линейные уравнения', rows: [
        ['Вид', R`ax=b \Rightarrow x=\dfrac{b}{a}`],
        ['Перенос слагаемого', R`x+5=12 \Rightarrow x=12-5`],
        ['Пример', R`3x-7=2x+5 \Rightarrow 3x-2x=5+7 \Rightarrow x=12`],
      ], tip: 'При переносе слагаемого из одной части уравнения в другую его знак меняется на противоположный.' },
    ],
  },
  {
    num: '5', name: 'Геометрия', icon: '○',
    groups: [
      { title: 'Окружность и круг', rows: [
        ['Диаметр', R`d=2r`],
        ['Длина окружности', R`C=2\pi r=\pi d`],
        ['Площадь круга', R`S=\pi r^2`],
        ['Число π', R`\pi\approx3{,}14`],
      ] },
      { title: 'Фигуры и тела', rows: [
        ['Прямоугольник', R`P=2(a+b),\qquad S=ab`],
        ['Квадрат', R`P=4a,\qquad S=a^2`],
        ['Прямоугольный параллелепипед', R`V=abc`],
        ['Куб', R`V=a^3`],
        ['Сумма углов треугольника', R`180^\circ`],
      ] },
    ],
  },
];
