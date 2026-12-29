/* offerdetails js */

//------------------------------------------------------------------------------
// gallery
//------------------------------------------------------------------------------

(function ( $ ) {

    $.fn.asariplug_offerdetails_gallery = function(options) {

        var settings = $.extend({

            timer:0,
            current:0,
            bw:4000,
            ratioX:4,
            ratioY:3,
            mode: 'fitInside', //fitOutside, fitInside, floatRandom
            backgroundcolor:'#f9f9f9'
        }, options);

        return this.each(function()
        {
            function asariplug_odimage_init()
            {
//console.log("\n"+'Run: asariplug_odimage_init()'+"\n");

                var width = $prev.width(),
                    ratio = settings.ratioY / settings.ratioX;

                $prev.css('height', Math.round(width * ratio));
                asariplug_odimagefit($prev, settings.mode);
            }


            function asariplug_odimagefit_floatRandom(el)
            {
                var vt = parseInt( Math.abs( el.parent().height() - el.height() ) ),
                    vl = parseInt( Math.abs( el.parent().width() - el.width() ) ),

                    offset = el.position();

                var l = 0; //Math.floor((Math.random() * -vl) + 1);
                if (parseInt(offset.left) == 0)
                    l = -vl;

                var t = 0; //Math.floor((Math.random() * -vt) + 1);
                if (parseInt(offset.top) == 0)
                    t = -vt;

                el.animate({top:t, left:l}, {

                    easing: 'easeInOutSine',
                    duration: 8000,
                    done: function() {
                        asariplug_odimagefit_floatRandom(el);
                    }

                });

            }

            function asariplug_odimagefit(el, fitType)
            {
//console.log("\n"+'Run: asariplug_odimagefit()'+"\n");

                var cw = el.width(),
                    ch = el.height(),
                    $image = el.children('img:first');

//console.log("\n"+'fitType = '+fitType+"\n"+'ch = '+ch+"\n"+'cw = '+cw+"\n");

                //$image.attr('style','width:auto;');
                $image.css('position','absolute');
                $image.css('top','0px');
                $image.css('left','0px');

                $image.css('height','auto');
                $image.css('max-height','1000%');
                $image.css('width','auto');
                $image.css('max-width','1000%');


                var tw = $image.width();
                var th = $image.height();
                var tratio = th/tw;

                if (tratio >= 1)
                {
                    if (fitType == 'fitInside')
                        $image.css('height', ch);
                    else
                        $image.css('width', cw);
                }
                else
                {
                    if(fitType == 'fitInside')
                    {
                        $image.css('width', cw);
                    }
                    else
                    {
                        $image.css('height', ch);
                    }
                }

                var offsetX = -Math.round(($image.width() - cw) / 2);
                var offsetY = -Math.round(($image.height() - ch) / 2);

                $image.css('top', offsetY + 'px');
                $image.css('left', offsetX + 'px');

                if(fitType == 'floatRandom')
                {

                    $image.stop(true);

                    var imgWidth = Math.round($image.width() * 1.2),
                        imgHeight = Math.round($image.height() * 1.2);

                    $image.css({'width': imgWidth, 'height': imgHeight});

                    asariplug_odimagefit_floatRandom($image);
                }

                selfLastWidth = $prev.width();
                selfLastHeight = $prev.height();
            }

            var self = $(this),

                selfLastWidth = 0,
                selfLastHeight = 0;

            // mode from cls

            var classList = self.attr('class').split(/\s+/);
            jQuery.each(classList,function(key,val){
                var els = val.split('_');
                if( els[0] == 'mode')
                    settings.mode = els[1];

                if( els[0] == 'ratioX')
                    settings.ratioX = els[1];

                if( els[0] == 'ratioY')
                    settings.ratioY = els[1];
            });

            //--

            self.wrap('<div class="asariplug_offerdetails_gallery" />');
            self.addClass('asariplug_offerdetails_gallery_feed');
            self.before('<a class="asariplug_offerdetails_gallery_mainimg"><img src=""></a>');

            self.after('<div class="asariplug_offerdetails_gallery_feed_hidden"></div>');

            self.children('a').each( function() {

                self.next('div.asariplug_offerdetails_gallery_feed_hidden').append('<a class="cbox" rel="asariplug_gal" href="'+$(this).attr('href')+'"></a>');

            });

            var $prev = self.prev('a.asariplug_offerdetails_gallery_mainimg'),
                $image = $prev.children('img:first');

            $prev.css('background-color',settings.backgroundcolor);

/*            $prev.children('img:first').load(function() {
                asariplug_odimagefit($prev, settings.mode);
            });*/


            self.parent().find('img').on('dragstart', function(event) { event.preventDefault(); });

            self.children('a').mouseup(function() {

                $image.attr('src', $(this).attr('href'));
                $image.load(function() {
                    asariplug_odimagefit($prev, settings.mode);
                });

                return false;
            });

            $prev.mouseup(function() {

                if (jQuery(window).width() < 770)
                    return false;

                var cs = jQuery(this).children('img:first').attr('src');
                jQuery(this).nextAll('.asariplug_offerdetails_gallery_feed_hidden').children('a').each(function() {

                    if (jQuery(this).attr('href') == cs)
                        jQuery(this).trigger('click');
                });
            });

            // main img swipe

            $prev.on('swiperight', function(event)
            {
                    event.stopPropagation();
                    event.preventDefault();

                    var currentImg = $image.attr('src');
                    var idx = 0;
                    self.children('a').each(function () {

                        if (jQuery(this).attr('href') == currentImg)
                            idx = jQuery(this).index();

                    });

                    var nc = self.children('a').length;

                    if ((nc - 1) == idx)
                        idx = 0;
                    else
                        idx++;

                    self.children('a').each(function () {

                        if (idx == jQuery(this).index())
                            $image.attr('src', $(this).attr('href'));

                    });

            });

            $prev.on('swipeleft', function(event)
            {
                event.stopPropagation();
                event.preventDefault();

                var currentImg = $image.attr('src');
                var idx = 0;
                self.children('a').each(function () {

                    if (jQuery(this).attr('href') == currentImg)
                        idx = jQuery(this).index();

                });

                var nc = self.children('a').length;

                if (idx == 0)
                    idx = nc - 1;
                else
                    idx--;

                self.children('a').each(function () {

                    if (idx == jQuery(this).index())
                        $prev.children('img:first').attr('src', $(this).attr('href'));

                });

            });

            // miniatures swipe

            self.on('swiperight', function(event){

                    event.preventDefault();
                    event.stopPropagation();

                    self.nextAll('.asariplug_offerdetails_gallery_feed_left').trigger('mouseup');

            });

            self.on('swipeleft', function(event){

                event.preventDefault();
                event.stopPropagation();

                self.nextAll('.asariplug_offerdetails_gallery_feed_right').trigger('mouseup');

            });

            //----


            //self.prev('a.asariplug_offerdetails_gallery_mainimg').children('img').attr('src', self.children('a').attr('href') );

            self.after('<div class="asariplug_offerdetails_gallery_feed_left">&nbsp;</div>');
            self.after('<div class="asariplug_offerdetails_gallery_feed_right">&nbsp;</div>');



            self.parent().children('.asariplug_offerdetails_gallery_feed_left').mouseup( function(){


                var p;
                p = self.children('a:last-child').detach();
                p.css('width','0px');
                self.prepend(p);

                p.animate({
                    width: 110
                }, 1000, function() {

                    p = null;

                });


            });

            self.parent().children('.asariplug_offerdetails_gallery_feed_right').mouseup( function(){

                self.children('a:first-child').animate({
                    width: 0
                }, 1000, function() {

                    jQuery(this).detach();
                    jQuery(this).appendTo(self);
                    jQuery(this).css('width','');

                    //p = null;

                });

            });


            // on window load

            $( window ).load(function() {
                asariplug_odimage_init();
            });


            // on window resize

            var timer1 = 0;
            $( window ).resize(function() {

                if (!timer1) {

                    timer1 = setTimeout(function() {
                        timer1 = 0;
                        var gWidth = $prev.width(),
                            gHeight = $prev.height();

                        if (gWidth != selfLastWidth
                            || gHeight != selfLastHeight
                        )
                            asariplug_odimage_init();

                    }, 200);

                }
            });



            jQuery('a.cbox').colorbox({maxWidth:'90%', maxHeight:'90%', photo:true});
            self.children('a').first().trigger('mouseup');

        });
    };

}( jQuery ));

//------------------------------------------------------------------------------
// gallery deprecated
//------------------------------------------------------------------------------

(function ( $ ) {

	$.fn.netgmxGallery = function(options) {

		var settings = $.extend({

            timer: 0,
            current: 0,
            bw: 4000
        }, options);

		return this.each(function() {

			var self=$(this);

			self.wrap('<div class="netgmx_gallery_outer" />');
	        self.addClass('netgmx_gallery_inner');
	        self.before('<a href="" class="colorbox" rel="gal"><img src=""></a>');

	        self.prev().mousedown(function(){

	        	self.children('a').trigger('click');
	        	//return false;
	        } );

	        self.prev('a').attr('href', self.children('a:first-child').attr('href') );
	        self.prev('a').children('img').attr('src', self.children('a:first-child').attr('href') );

			self.children('a').mouseup( function(){

				self.prev('a').attr('href', $(this).attr('href') );
	        	self.prev('a').children('img').attr('src', $(this).attr('href') );

			});

			self.after('<div class="netgmx_gallery_left">&nbsp;</div>');
	        self.after('<div class="netgmx_gallery_right">&nbsp;</div>');

	        self.parent().children('.netgmx_gallery_left').mouseup( function(){

	        	var p;
				p=self.children('a:first-child');

        		p.animate({
				    width: 0
					}, 1000, function() {

				    p.detach();
					p.appendTo(self);

	        		p = null;
				 });

	        });

	        self.parent().children('.netgmx_gallery_right').mouseup( function(){

	        	var p;
				p=self.children('a:last-child').detach();
				p.css('width','0px');
				p.prependTo(self);

				p.animate({
				    width: 110
					}, 1000, function() {

				    jQuery(p).css('width','');
	        		p = null;

				 });

                //jQuery.colorbox.remove();
                //jQuery('.netgmx_gallery_outer a').colorbox();
	        });

 		});
 	};

}( jQuery ));

//------------------------------------------------------------------------------
// responsive
//------------------------------------------------------------------------------

function asariplug_offerdetails_responsive()
{
		jQuery('.asariplug_common_row2col').each(function() {

			self=jQuery(this);

			if(self.width()>768)
			{
				self.children('div').css('width','49%');
				self.children('div').css('float','left');
			}
			else
			{
				self.children('div').css('width','100%');
				self.children('div').css('float','none');
			}

		});
}

//------------------------------------------------------------------------------
// doc ready
//------------------------------------------------------------------------------


jQuery(document).ready(function()
{

	asariplug_offerdetails_responsive();
	jQuery(window).resize(function() {
		asariplug_offerdetails_responsive();
	});

	jQuery('.asariplug_offerdetails_photos').asariplug_offerdetails_gallery();

});