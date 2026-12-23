"""Mix the catwalk cut at 48 kHz. Times in seconds match the cuts in direct.js."""
from array import array
from math import sin,pi,exp
from random import Random
import wave
rate=48000
rng=Random(81)
out=array('f',[0])*(rate*14*2)
def clip(name,start,offset,duration,gain):
    with wave.open('edit/audio/'+name+'.wav') as f:
        assert (f.getframerate(),f.getnchannels(),f.getsampwidth())==(rate,2,2)
        f.setpos(round(offset*rate))
        data=array('h',f.readframes(round(duration*rate)))
    for i,x in enumerate(data):
        fade=min(1,(len(data)-i)/(rate*.025),i/(rate*.004))
        out[round(start*rate)*2+i]+=gain*fade*x/32768
def effect(start,duration,amp,fn,pan=0):
    for i in range(round(rate*duration)):
        x=fn(i/rate)*amp
        j=(round(rate*start)+i)*2
        if j+1>=len(out):break
        out[j]+=x*(1-pan)
        out[j+1]+=x*(1+pan)
def noise(t):return rng.uniform(-1,1)
def click(s):
    effect(s,.055,.35,lambda t:exp(-t*136)*(sin(5100*t)+.5*noise(t)))
    effect(s+.034,.05,.22,lambda t:exp(-t*158)*(sin(7900*t)+.45*noise(t)))
def shutter(s,pan):
    for offset,pitch,amp in [(0,1220,.18),(.028,710,.14),(.084,520,.16)]:
        effect(s+offset,.12,amp,lambda t:exp(-t*62)*(noise(t)+.55*sin(t*2*pi*pitch)),pan)
def heel(s):
    effect(s,.12,.19,lambda t:exp(-t*42)*(sin(2*pi*(166*t+2.7*(1-exp(-100*t))))+.3*noise(t)))
clip('strut',2.98,0,8.02,.76)
clip('llama',11.44,.2,.79,1.05)
for s,hz in [(0,494),(.12,740),(.26,988),(.83,659)]:
    effect(s,.65,.085,lambda t:sin(2*pi*hz*t)*exp(-7*t)*min(1,t*120))
effect(.83,.45,.12,lambda t:sin(2*pi*(88*t+7*(1-exp(-20*t))))*exp(-10*t))
click(2.23)
effect(2.28,.72,.093,lambda t:sin(2*pi*(95*t+300*t*t))*exp(-6*t)*min(1,t*55)+noise(t)*.24*t)
for j,s in enumerate([1,2.50,3.50,4.50,5,6,7,8]):shutter(s+2,(-1)**j*.32)
for s in [1.5,2,4,5.5,6.5,7.5,9.09,9.32]:heel(s+2)
click(13.04)
for hz in [987.77,1480]:
    effect(13.19,.7,.095,lambda t:sin(2*pi*hz*t)*exp(-9*t)*min(1,t*150))
# Tame transients before AAC encoding.
from math import tanh
with wave.open('edit/audio/mix.wav','wb') as f:
    f.setparams((2,2,rate,0,'NONE',''))
    f.writeframes(array('h',(round(30000*tanh(1.7*x)) for x in out)).tobytes())
