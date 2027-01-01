"""Mono field recordings imagined from air, resonators and reflected sound."""
import numpy as np

rate = 48000
length = 24
t = np.arange(rate * length) / rate
hz = np.fft.rfftfreq(len(t), 1 / rate)
tau = 2 * np.pi


def render(name):
    rng = np.random.default_rng(int.from_bytes(name.encode()))
    rand = rng.uniform

    def band(lo, hi):
        f = hz / hi
        shape = 1 / (1 + f**4) * hz**2 / (hz**2 + lo**2)
        a = np.fft.irfft(np.fft.rfft(rng.standard_normal(len(t))) * shape)
        return a / a.std()

    def drift(speed):
        return np.tanh(band(.001, speed))

    def phase(freq):
        # Whole cycles keep the oscillator continuous around the circle.
        return tau / rate * np.cumsum(freq + (round(freq.sum()/rate)*rate-freq.sum())/len(t))

    def tail(a, seconds, send):
        impulse = band(140, 2600) * np.exp(-t * 7 / seconds)
        impulse /= np.linalg.norm(impulse)
        return a + send * np.fft.irfft(np.fft.rfft(a) * np.fft.rfft(np.roll(impulse, 2100)))

    def add(at, signal, amplitude=1):
        start = round(at * rate) % len(t)
        n = min(len(t)-start, len(signal))
        out[start:start+n] += amplitude * signal[:n]
        out[:len(signal)-n] += amplitude * signal[n:]

    out = np.zeros(len(t))
    if name in ('breeze', 'mountain', 'waste'):
        lo, hi, gust, whistle = {
            'breeze': (120, 960, .36, 880),
            'mountain': (62, 360, .21, 366),
            'waste': (36, 133, .12, 163),
        }[name]
        pressure = drift(gust) + .42*drift(gust*4)
        out = band(lo, hi) * (1 + .48*pressure)
        out += band(900, 4400) * (.18 if name == 'breeze' else .053) * (1 + .7*drift(.62))
        for step in (1, 1.48, 2.02):
            note = phase(whistle * step * (1+.054*pressure+.009*drift(8)))
            out += (.18 + .17*drift(.32)) * np.sin(note) * (1+.8*pressure)
        if name == 'waste':
            for _ in range(110):
                v = t[:4300]
                add(rand(0,length), np.exp(-v*rand(62,210))*np.sin(tau*v*rand(800,3400)), .36)
    if name in ('surf', 'torrent'):
        out = band(94, 680) * (.42+.14*drift(.43))
        hiss = band(780, 6700)
        foam = band(42, 180)
        if name == 'surf':
            for at in [1, 6.8, 10.7, 15.4, 20.3]:
                v = t[:7*rate]
                add(at, foam[:len(v)]*np.exp(-((v-.6)/.51)**2),rand(.95,1.8))
                add(at+.32, np.roll(hiss,int(rate*at))[:len(v)]*(1-np.exp(-v*3))*np.exp(-v*.63),rand(.9,1.6))
        else:
            out += .63*hiss*(1+.16*drift(3)) + .35*foam
        for _ in range(3200):
            v=t[:1700]
            add(rand(0,length),np.sin(tau*v*rand(420,5100)*(1+v*2))*np.exp(-v*174),rand(.04,.29))
    if name in ('bronze', 'silver'):
        large=name=='bronze'
        base=138 if large else 1066
        strikes=[.3] if large else [.4,.62,1.34,1.63,2.23,7.17,7.32,8.13,16.3,16.71,17.6]
        for at in strikes:
            strength=rand(.4,1)
            v=t[:rate*(18 if large else 2)]
            for ratio,gain,life in [(1,.4,3.2),(2,1,2.3),(2.39,.56,1.9),(3.02,.21,1.28),
                                    (4.03,.66,1.4),(5.49,.32,.66),(6.81,.19,.42),(8.14,.32,.27)]:
                a = gain*(1-np.exp(-v*740))*np.exp(-v/(life if large else life*.086))
                for detune in (0,rand(.0007,.003)):
                    add(at,a*np.sin(tau*base*ratio*(1+detune)*v),strength)
            add(at,rng.normal(size=3200)*np.exp(-t[:3200]*149),.24*strength)
        out=tail(out,5.4 if large else 1.1,.52)
    if name == 'harbour':
        out=.12*band(220,720)
        for i in range(17):
            pitch=rand(84,204)
            note=phase(pitch*(1+.13*drift(2)+.017*drift(12)))
            mouth=drift(3)
            voice=np.zeros_like(t)
            for h in range(1,13):
                amp=.12/h+np.exp(-((pitch*h-510-157*mouth)/180)**2)+.28*np.exp(-((pitch*h-1430+350*mouth)/200)**2)
                voice += np.sin(note*h)*amp
            out+=voice*(.5+.5*drift(1))**3*(.5+.5*drift(7))*.13
        for at in (.8,3.18,8.3,9.8,16.67,20.83):
            v=t[:rate]
            f=rand(110,240)*(1+.14*np.sin(5*v)+.027*np.sin(83*v))
            note=tau*np.cumsum(f)/rate
            add(at,np.arctan(4*np.sin(note))*np.sin(v*np.pi)**3*(1+.5*np.cos(v*rand(110,166))),.43)
        out=tail(out,1.7,.61)
    if name == 'drip':
        out=.035*band(35,144)
        for at in [1.4,1.72,5.1,8.84,13.62,13.95,14.4,20.3]:
            v=t[:rate//2]
            f=rand(480,1520)
            add(at,(1-np.exp(-v*1300))*np.exp(-v*43)*np.sin(tau*v*f*(1+.7*v)),rand(.35,.86))
            add(at-.006,np.exp(-v*400)*rng.standard_normal(len(v)),.18)
        out=tail(out,6.1,1.45)
        out=np.roll(out,-np.argmin(np.abs(out[:rate])))
    if name == 'ravens':
        for at in [1.4,2.2,3.3,9.1,9.58,17,18.4]:
            v=t[:int(rand(.32,.62)*rate)]
            a=v/v[-1]
            f=rand(328,453)*(1+.13*np.sin(4*a)-.19*a+.045*np.sin(v*196))
            note=tau*np.cumsum(f)/rate
            call=np.tanh(np.sin(note)*2+.84*np.sin(note*2)+.15*rng.normal(size=len(v)))
            add(at,call*np.sin(np.pi*a)**.67*(.6+.4*np.sin(note*.115)),rand(.25,.88))
        out=tail(out,2.8,.71)
    if name == 'wings':
        air=band(28,177)
        edge=band(300,1500)
        for at in (4,6.3,8.72,11.27):
            v=t[:rate*2]
            add(at,(air[:len(v)]*np.exp(-((v-.57)/.32)**2)+edge[:len(v)]*.26*np.exp(-((v-.78)/.46)**2)),rand(.57,1))
            air=np.roll(air,2*rate)
            edge=np.roll(edge,2*rate)
        out=tail(out,4,.72)
    if name == 'monolith':
        out=.21*band(24,88)
        for h in (1,1.006,1.49,2,2.013,3.014,4.05,7.02):
            out+=np.sin(phase(52*h+.31*drift(.14)))*(.8+.28*drift(.22))/h
    return out
