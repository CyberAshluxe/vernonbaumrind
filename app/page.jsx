import AuthorSite from "./author-site";
import {initialContent} from "./data";
export default function Page(){const {samples,displaySamples,...publicContent}=initialContent;return <AuthorSite initial={publicContent}/>;}
