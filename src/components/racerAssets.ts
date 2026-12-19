import burgerImg from '../assets/images/racer_burger_1797702109173.jpg';
import donutImg from '../assets/images/racer_donut_1797702111152.jpg';
import friesImg from '../assets/images/racer_fries_1797702111143.jpg';
import hotdogImg from '../assets/images/racer_hotdog_1797702111248.jpg';
import pizzaImg from '../assets/images/racer_pizza_1797702110370.jpg';
import type { RacerId } from '../game/types';

export const RACER_IMAGES: Record<RacerId, string> = {
  burger: burgerImg,
  pizza: pizzaImg,
  hotdog: hotdogImg,
  donut: donutImg,
  fries: friesImg,
};
